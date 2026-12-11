const FoodCache = require("../models/FoodCache");

const USDA_BASE_URL = "https://api.nal.usda.gov/fdc/v1";

function getApiKey() {
  return process.env.USDA_API_KEY || "DEMO_KEY";
}

function round1(val) {
  return Math.round((Number(val) || 0) * 10) / 10;
}

function extractNutrientsPer100g(foodNutrients = []) {
  const result = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    fiber: 0,
    sugar: 0,
    sodium: 0,
  };

  for (const item of foodNutrients) {
    const number = String(item.nutrientNumber ?? item.nutrient?.number ?? "");
    const name = String(item.nutrientName ?? item.nutrient?.name ?? "").toLowerCase();
    const unit = String(item.unitName ?? item.nutrient?.unitName ?? "").toUpperCase();
    const val = Number(item.value ?? item.amount ?? 0);

    if (!Number.isFinite(val)) continue;

    if (
      (number === "208" || number === "957" || number === "958" || name.startsWith("energy")) &&
      (unit === "KCAL" || unit === "")
    ) {
      if (result.calories === 0 || number === "208") {
        result.calories = Math.round(val);
      }
    } else if (number === "203" || name === "protein") {
      result.protein = round1(val);
    } else if (number === "205" || name.includes("carbohydrate, by difference")) {
      result.carbs = round1(val);
    } else if (number === "204" || name.includes("total lipid")) {
      result.fats = round1(val);
    } else if (number === "291" || name.includes("fiber, total dietary")) {
      result.fiber = round1(val);
    } else if (number === "269" || name.includes("sugars, total") || name.includes("total sugars")) {
      result.sugar = round1(val);
    } else if (number === "307" || name.startsWith("sodium")) {
      result.sodium = Math.round(val);
    }
  }

  return result;
}

function extractPortions(rawFood) {
  const portions = [];

  if (Array.isArray(rawFood.foodPortions)) {
    for (const p of rawFood.foodPortions) {
      if (p.gramWeight > 0) {
        const amount = p.amount || 1;
        const unit =
          p.measureUnit?.name && p.measureUnit.name !== "undetermined"
            ? p.measureUnit.name
            : p.modifier || "serving";
        portions.push({
          id: String(p.id || `${amount}_${unit}`),
          label: `${amount} ${unit}`.trim(),
          gramWeight: Number(p.gramWeight),
        });
      }
    }
  }

  if (portions.length === 0 && rawFood.servingSize > 0) {
    portions.push({
      id: "branded_serving",
      label: `1 serving (${rawFood.servingSize}${rawFood.servingSizeUnit || "g"})`,
      gramWeight: Number(rawFood.servingSize),
    });
  }

  return portions;
}

function normalizeUsdaFood(rawFood) {
  return {
    fdcId: rawFood.fdcId,
    description: rawFood.description || "Unknown food",
    brandOwner: rawFood.brandOwner || rawFood.brandName || "",
    dataType: rawFood.dataType || "USDA",
    foodCategory: rawFood.foodCategory?.description || rawFood.foodCategory || "",
    nutrientsPer100g: extractNutrientsPer100g(rawFood.foodNutrients || []),
    portions: extractPortions(rawFood),
  };
}

async function searchUsdaFoods(
  { query, dataType = "", pageSize = 18, pageNumber = 1 },
  fetchImpl = globalThis.fetch
) {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery) {
    return { query: "", totalHits: 0, source: "usda", foods: [] };
  }

  const normalizedDataType = String(dataType || "").trim();
  const cacheKey = `search:${cleanQuery.toLowerCase()}:${normalizedDataType}:${pageSize}:${pageNumber}`;

  try {
    const cached = await FoodCache.findOne({ cacheKey }).lean();
    if (cached?.payload) {
      return { ...cached.payload, source: "cache" };
    }
  } catch {
    // Non-fatal cache miss
  }

  const params = new URLSearchParams({
    api_key: getApiKey(),
    query: cleanQuery,
    pageSize: String(Math.min(50, Math.max(1, Number(pageSize) || 18))),
    pageNumber: String(Math.max(1, Number(pageNumber) || 1)),
  });
  if (normalizedDataType) {
    params.set("dataType", normalizedDataType);
  }

  const response = await fetchImpl(`${USDA_BASE_URL}/foods/search?${params.toString()}`);
  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    const err = new Error(
      response.status === 429
        ? "USDA FoodData Central rate limit reached. Add USDA_API_KEY in backend/.env for higher limits."
        : `USDA API error (${response.status}): ${errText || response.statusText}`
    );
    err.status = response.status === 429 ? 429 : 502;
    throw err;
  }

  const data = await response.json();
  const foods = (data.foods || []).map(normalizeUsdaFood);

  const payload = {
    query: cleanQuery,
    totalHits: data.totalHits || foods.length,
    source: "usda",
    foods,
  };

  try {
    await FoodCache.findOneAndUpdate(
      { cacheKey },
      {
        cacheKey,
        kind: "search",
        payload,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
      },
      { upsert: true }
    );
  } catch {
    // Non-fatal cache write error
  }

  return payload;
}

async function getUsdaFoodById(fdcId, fetchImpl = globalThis.fetch) {
  const id = Number(fdcId);
  if (!Number.isFinite(id) || id <= 0) {
    const err = new Error("Valid numeric fdcId is required");
    err.status = 400;
    throw err;
  }

  const cacheKey = `detail:${id}`;
  try {
    const cached = await FoodCache.findOne({ cacheKey }).lean();
    if (cached?.payload) {
      return { food: cached.payload, source: "cache" };
    }
  } catch {
    // Non-fatal cache read error
  }

  const params = new URLSearchParams({ api_key: getApiKey() });
  const response = await fetchImpl(`${USDA_BASE_URL}/food/${id}?${params.toString()}`);
  if (!response.ok) {
    const err = new Error(`Failed to fetch USDA food ${id} (${response.status})`);
    err.status = response.status === 404 ? 404 : 502;
    throw err;
  }

  const raw = await response.json();
  const food = normalizeUsdaFood(raw);

  try {
    await FoodCache.findOneAndUpdate(
      { cacheKey },
      {
        cacheKey,
        kind: "detail",
        payload: food,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      },
      { upsert: true }
    );
  } catch {
    // Non-fatal cache write error
  }

  return { food, source: "usda" };
}

module.exports = {
  extractNutrientsPer100g,
  extractPortions,
  normalizeUsdaFood,
  searchUsdaFoods,
  getUsdaFoodById,
};
