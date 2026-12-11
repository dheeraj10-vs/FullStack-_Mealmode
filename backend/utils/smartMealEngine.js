const {
  findFoodsForPlan,
  MEAL_TYPES,
} = require("./indianFoodService");
const { isFoodAllowedForPreference } = require("./preferenceValidation");

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const SLOT_TARGETS = {
  Breakfast: { calories: 0.22, protein: 0.2, carbs: 0.2, fats: 0.2 },
  "Morning Snack": { calories: 0.08, protein: 0.05, carbs: 0.07, fats: 0.05 },
  Lunch: { calories: 0.28, protein: 0.25, carbs: 0.28, fats: 0.28 },
  "Pre-workout": { calories: 0.1, protein: 0.1, carbs: 0.15, fats: 0.05 },
  "Post-workout": { calories: 0.12, protein: 0.2, carbs: 0.12, fats: 0.12 },
  Dinner: { calories: 0.2, protein: 0.2, carbs: 0.18, fats: 0.3 },
};

function hashSeed(value) {
  let hash = 2166136261;
  for (const char of String(value)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandom(seed) {
  let state = hashSeed(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function foodId(food) {
  return String(food.fdcId || food._id || food.id || food.name);
}

function isFoodAllowed(
  food,
  foodPreference = "Both",
  allergies = [],
  dislikedFoods = []
) {
  return (
    Array.isArray(food.ingredients) &&
    food.ingredients.length > 0 &&
    food.nutritionComplete !== false &&
    Number(food.nutrientsPer100g?.calories) > 0 &&
    isFoodAllowedForPreference(
      food,
      foodPreference,
      allergies,
      dislikedFoods
    )
  );
}

function scaleFood(food, grams) {
  const portion = Math.max(20, Math.min(600, Math.round(grams)));
  const ratio = portion / 100;
  const nutrients = food.nutrientsPer100g || {};
  return {
    fdcId: foodId(food),
    foodId: foodId(food),
    name: food.description || food.name,
    foodType: food.foodType,
    ingredients: food.ingredients || [],
    proteinSource: food.proteinSource || "plant",
    mealTypes: food.mealTypes || [],
    grams: portion,
    calories: Math.round((nutrients.calories || 0) * ratio),
    protein: Math.round((nutrients.protein || 0) * ratio * 10) / 10,
    carbs: Math.round((nutrients.carbs || 0) * ratio * 10) / 10,
    fats: Math.round((nutrients.fats || 0) * ratio * 10) / 10,
  };
}

function sumNutrition(items) {
  return items.reduce(
    (total, item) => ({
      calories: total.calories + item.calories,
      protein: total.protein + item.protein,
      carbs: total.carbs + item.carbs,
      fats: total.fats + item.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );
}

function getTarget(profile, mealType) {
  const shares = { ...SLOT_TARGETS[mealType] };
  if (profile.workoutTiming === "morning") {
    if (mealType === "Breakfast") shares.calories = 0.18;
    if (mealType === "Pre-workout") shares.calories = 0.12;
    if (mealType === "Post-workout") shares.calories = 0.14;
    if (mealType === "Dinner") shares.calories = 0.18;
  }
  return {
    calories: Math.round(profile.dailyCalorieTarget * shares.calories),
    protein: profile.dailyProteinTarget * shares.protein,
    carbs: profile.dailyCarbsTarget * shares.carbs,
    fats: profile.dailyFatsTarget * shares.fats,
  };
}

function getPortions(combo, targetCalories, calorieShares) {
  return combo.map((food, index) => {
    const grams =
      (targetCalories * calorieShares[index] * 100) /
      Math.max(1, food.nutrientsPer100g.calories);
    return scaleFood(food, grams);
  });
}

function scoreItems(items, target, context, random) {
  const actual = sumNutrition(items);
  const calorieError =
    Math.abs(actual.calories - target.calories) / Math.max(100, target.calories);
  const proteinError =
    Math.abs(actual.protein - target.protein) / Math.max(5, target.protein);
  const carbError =
    Math.abs(actual.carbs - target.carbs) / Math.max(5, target.carbs);
  const fatError = Math.abs(actual.fats - target.fats) / Math.max(5, target.fats);
  const ids = new Set(items.map((item) => item.foodId));
  const ingredients = new Set(
    items.flatMap((item) =>
      item.ingredients.map((ingredient) => String(ingredient).toLowerCase())
    )
  );
  let score =
    calorieError * 2.2 +
    proteinError * 1.8 +
    carbError * 0.9 +
    fatError * 0.75;

  for (const id of ids) {
    if (context.recentFoodIds.has(id)) score += 0.75;
  }
  for (const ingredient of ingredients) {
    if (context.recentIngredients.has(ingredient)) score += 0.08;
  }
  const sources = new Set(items.map((item) => item.proteinSource));
  for (const source of sources) {
    if (context.recentProteinSources.has(source)) score += 0.12;
  }
  for (const item of items) {
    const itemName = String(item.name).toLowerCase();
    if (
      context.recentMealNames &&
      [...context.recentMealNames].some(
        (name) => name.includes(itemName) || itemName.includes(name)
      )
    ) {
      score += 0.35;
    }
  }

  return score + random() * 0.04;
}

function buildCombinations(candidates, target, context, random) {
  const combinations = [];
  const shuffled = [...candidates];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  const limit = Math.min(shuffled.length, 100);
  for (let i = 0; i < limit; i += 1) {
    combinations.push({
      foods: [shuffled[i]],
      calorieShares: [1],
    });
    for (let j = i + 1; j < limit; j += 1) {
      for (const firstShare of [0.3, 0.45, 0.6, 0.75]) {
        combinations.push({
          foods: [shuffled[i], shuffled[j]],
          calorieShares: [firstShare, 1 - firstShare],
        });
      }
    }
  }

  return combinations
    .map(({ foods, calorieShares }) => {
      const items = getPortions(foods, target.calories, calorieShares);
      return {
        items,
        score: scoreItems(items, target, context, random),
      };
    })
    .sort((a, b) => a.score - b.score);
}

function makeError(message) {
  const error = new Error(message);
  error.status = 422;
  return error;
}

async function loadCandidateFoods({
  foodPreference,
  allergies,
  dislikedFoods = [],
  foodSearch = findFoodsForPlan,
}) {
  const foods = await foodSearch();
  return foods.filter((food) =>
    isFoodAllowed(food, foodPreference, allergies, dislikedFoods)
  );
}

function getIdsFromMeals(meals = []) {
  const ids = new Set();
  for (const meal of meals) {
    for (const item of meal.items || []) {
      const id = item.foodId || item.food?._id || item.food;
      if (id) ids.add(String(id));
    }
    if (meal.mainFoodId) ids.add(String(meal.mainFoodId));
  }
  return ids;
}

function getMainFoodIds(meals = []) {
  return new Set(
    meals
      .map((meal) => {
        if (meal.mainFoodId) return String(meal.mainFoodId);
        const main = [...(meal.items || [])].sort(
          (a, b) => Number(b.calories || 0) - Number(a.calories || 0)
        )[0];
        const id = main?.foodId || main?.food?._id || main?.food;
        return id ? String(id) : null;
      })
      .filter(Boolean)
  );
}

function getIngredientsFromMeals(meals = []) {
  return new Set(
    meals.flatMap((meal) =>
      (meal.items || []).flatMap((item) =>
        (item.ingredients || []).map((ingredient) =>
          String(ingredient).toLowerCase()
        )
      )
    )
  );
}

function getProteinSourcesFromMeals(meals = []) {
  return new Set(
    meals.flatMap((meal) =>
      (meal.items || []).map((item) => item.proteinSource).filter(Boolean)
    )
  );
}

function plainPlanEntry(entry) {
  return entry?.toObject ? entry.toObject() : entry;
}

async function generateMeal({
  mealType,
  profile,
  foods,
  context,
  random,
  excludedIds = new Set(),
}) {
  const target = getTarget(profile, mealType);
  const candidates = foods.filter(
    (food) =>
      food.mealTypes?.includes(mealType) &&
      !excludedIds.has(foodId(food)) &&
      food.nutrientsPer100g?.calories > 0
  );

  if (!candidates.length) {
    throw makeError(
      `Not enough suitable Indian foods in MongoDB for ${mealType}. Add more foods with this meal type, nutrition values, and ingredients.`
    );
  }

  const ranked = buildCombinations(candidates, target, context, random);
  if (!ranked.length) {
    throw makeError(
      `Not enough different Indian foods in MongoDB for ${mealType}. Add more suitable food records instead of repeating meals.`
    );
  }

  const chosen = ranked[Math.floor(random() * Math.min(4, ranked.length))];
  const totals = sumNutrition(chosen.items);
  const mainItem = [...chosen.items].sort(
    (a, b) => b.calories - a.calories
  )[0];

  return {
    mealType,
    targetCalories: target.calories,
    title: chosen.items
      .map((item) => `${item.name} (${item.grams}g)`)
      .join(" + "),
    foodType: chosen.items.some((item) => item.foodType === "Non-Vegetarian")
      ? "Non-Vegetarian"
      : "Vegetarian",
    mainFoodId: mainItem.foodId,
    proteinSource: mainItem.proteinSource,
    items: chosen.items,
    totals: {
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      fats: Math.round(totals.fats * 10) / 10,
    },
  };
}

async function generateDay({
  day,
  profile,
  foods,
  random,
  priorDays = [],
  nextDayMeals = [],
  existingMeals = [],
  onlyMealType,
}) {
  const meals = [];
  const dailyFoodIds = getIdsFromMeals(existingMeals);
  const recentFoodIds = new Set([
    ...getIdsFromMeals(priorDays.flatMap((entry) => entry.meals || [])),
    ...getIdsFromMeals(existingMeals),
  ]);
  const recentIngredients = new Set([
    ...getIngredientsFromMeals(priorDays.flatMap((entry) => entry.meals || [])),
    ...getIngredientsFromMeals(existingMeals),
  ]);
  const recentProteinSources = new Set([
    ...getProteinSourcesFromMeals(
      priorDays.flatMap((entry) => entry.meals || []).concat(existingMeals)
    ),
  ]);
  const slots = onlyMealType ? [onlyMealType] : MEAL_TYPES;

  for (const mealType of slots) {
    const previousDay = priorDays[priorDays.length - 1];
    const previousIds = getMainFoodIds(previousDay?.meals || []);
    const nextDayIds = getMainFoodIds(nextDayMeals);
    const excludedIds = new Set([...dailyFoodIds, ...previousIds, ...nextDayIds]);
    const meal = await generateMeal({
      mealType,
      profile,
      foods,
      context: { recentFoodIds, recentIngredients, recentProteinSources },
      random,
      excludedIds,
    });
    meals.push(meal);
    for (const item of meal.items) {
      dailyFoodIds.add(item.foodId);
      recentFoodIds.add(item.foodId);
      for (const ingredient of item.ingredients) {
        recentIngredients.add(String(ingredient).toLowerCase());
      }
      recentProteinSources.add(item.proteinSource);
    }
  }

  const totals = sumNutrition(meals.map((meal) => meal.totals));
  return {
    day,
    meals,
    totals: {
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      fats: Math.round(totals.fats * 10) / 10,
    },
    targets: {
      calories: profile.dailyCalorieTarget,
      protein: profile.dailyProteinTarget,
      carbs: profile.dailyCarbsTarget,
      fats: profile.dailyFatsTarget,
    },
  };
}

function validateProfile(profile) {
  if (
    !profile ||
    !Number.isFinite(Number(profile.dailyCalorieTarget)) ||
    Number(profile.dailyCalorieTarget) <= 0 ||
    !Number.isFinite(Number(profile.dailyProteinTarget)) ||
    !Number.isFinite(Number(profile.dailyCarbsTarget)) ||
    !Number.isFinite(Number(profile.dailyFatsTarget))
  ) {
    throw makeError("A valid calorie and macro profile is required to generate a meal plan.");
  }
}

async function generateWeeklyMealPlan({
  profile,
  userId = "",
  variationSeed = Date.now(),
  foodSearch = findFoodsForPlan,
  scope = "week",
  day,
  mealType,
  existingMeals = [],
}) {
  validateProfile(profile);
  if (!["week", "day", "meal"].includes(scope)) {
    throw makeError("Plan scope must be week, day, or meal.");
  }
  if (scope !== "week" && !DAYS.includes(day)) {
    throw makeError("A valid weekday is required to regenerate a day or meal.");
  }
  if (scope === "meal" && !MEAL_TYPES.includes(mealType)) {
    throw makeError("A valid meal type is required to regenerate a meal.");
  }

  const foods = await loadCandidateFoods({
    foodPreference: profile.foodPreference || "Both",
    allergies: profile.allergies || [],
    dislikedFoods: profile.dislikedFoods || [],
    foodSearch,
  });
  if (!foods.length) {
    throw makeError(
      "No suitable Indian foods were found in MongoDB. Add food records with category, ingredients, meal types, and nutrition values, then try again."
    );
  }

  const random = createRandom(
    [
      userId,
      profile.fitnessGoal,
      profile.activityLevel,
      profile.workoutTiming,
      profile.foodPreference,
      variationSeed,
    ].join(":")
  );
  const existingByDay = new Map(
    DAYS.map((weekDay) => [
      weekDay,
      existingMeals
        .filter((entry) => entry.day === weekDay)
        .map(plainPlanEntry),
    ])
  );
  const dayIndexes = scope === "week" ? DAYS : [day];
  const generatedDays = [];
  const generatedByDay = new Map();

  for (const targetDay of dayIndexes) {
    const existingDayMeals = existingByDay.get(targetDay) || [];
    const priorDayNames = DAYS.slice(0, DAYS.indexOf(targetDay)).slice(-2);
    const priorDays = priorDayNames.map((priorDay) => ({
      day: priorDay,
      meals: generatedByDay.get(priorDay) || existingByDay.get(priorDay) || [],
    }));
    const nextDayName = DAYS[DAYS.indexOf(targetDay) + 1];
    const nextDayMeals =
      scope === "week" || !nextDayName
        ? []
        : existingByDay.get(nextDayName) || [];
    const dayResult = await generateDay({
      day: targetDay,
      profile,
      foods,
      random,
      priorDays,
      nextDayMeals,
      existingMeals: scope === "meal" ? existingDayMeals.filter(
        (entry) => scope !== "meal" || entry.mealType !== mealType
      ) : [],
      onlyMealType: scope === "meal" ? mealType : undefined,
    });
    if (scope === "meal") {
      const preservedMeals = existingDayMeals.filter(
        (entry) => entry.mealType !== mealType
      );
      dayResult.meals = [
        ...preservedMeals,
        ...dayResult.meals,
      ].sort((a, b) => MEAL_TYPES.indexOf(a.mealType) - MEAL_TYPES.indexOf(b.mealType));
      const totals = sumNutrition(dayResult.meals.map((meal) => meal.totals || meal));
      dayResult.totals = {
        calories: Math.round(totals.calories),
        protein: Math.round(totals.protein * 10) / 10,
        carbs: Math.round(totals.carbs * 10) / 10,
        fats: Math.round(totals.fats * 10) / 10,
      };
    }
    generatedDays.push(dayResult);
    generatedByDay.set(targetDay, dayResult.meals);
  }

  const totalNutrition = sumNutrition(
    generatedDays.flatMap((entry) => entry.meals.map((meal) => meal.totals || meal))
  );
  const daysCount = scope === "week" ? 7 : 1;
  return {
    scope,
    days: generatedDays,
    meal: scope === "meal" ? generatedDays[0].meals[0] : undefined,
    totalNutrition: {
      calories: Math.round(totalNutrition.calories),
      protein: Math.round(totalNutrition.protein * 10) / 10,
      carbs: Math.round(totalNutrition.carbs * 10) / 10,
      fats: Math.round(totalNutrition.fats * 10) / 10,
    },
    averageDailyNutrition: {
      calories: Math.round(totalNutrition.calories / daysCount),
      protein: Math.round((totalNutrition.protein / daysCount) * 10) / 10,
      carbs: Math.round((totalNutrition.carbs / daysCount) * 10) / 10,
      fats: Math.round((totalNutrition.fats / daysCount) * 10) / 10,
    },
  };
}

const SMART_SUGGESTION_CATEGORIES = [
  { key: "Breakfast", mealType: "Breakfast", kind: "slot" },
  { key: "Lunch", mealType: "Lunch", kind: "slot" },
  { key: "Pre-Workout", mealType: "Pre-workout", kind: "slot" },
  { key: "Post-Workout", mealType: "Post-workout", kind: "slot" },
  { key: "Dinner", mealType: "Dinner", kind: "slot" },
  { key: "High-Protein", mealType: "Post-workout", kind: "protein" },
  { key: "Low-Calorie", mealType: "Morning Snack", kind: "low-calorie" },
];

function getSuggestionTarget(profile, remainingNutrition, definition) {
  const base = getTarget(profile, definition.mealType);
  const remaining = remainingNutrition || {};
  const caloriesLeft = Number.isFinite(Number(remaining.calories))
    ? Math.max(0, Number(remaining.calories))
    : profile.dailyCalorieTarget;
  const calories = definition.kind === "low-calorie"
    ? Math.max(100, Math.min(350, caloriesLeft || 350))
    : definition.kind === "protein"
      ? Math.max(100, Math.min(profile.dailyCalorieTarget * 0.3, caloriesLeft || profile.dailyCalorieTarget * 0.3))
      : Math.max(100, Math.min(base.calories, caloriesLeft || base.calories));
  const proteinLeft = Number.isFinite(Number(remaining.protein))
    ? Math.max(0, Number(remaining.protein))
    : profile.dailyProteinTarget;
  const carbsLeft = Number.isFinite(Number(remaining.carbs))
    ? Math.max(0, Number(remaining.carbs))
    : profile.dailyCarbsTarget;
  const fatsLeft = Number.isFinite(Number(remaining.fats))
    ? Math.max(0, Number(remaining.fats))
    : profile.dailyFatsTarget;
  let protein = definition.kind === "protein"
    ? Math.max(15, Math.min(proteinLeft || profile.dailyProteinTarget, profile.dailyProteinTarget * 0.3))
    : Math.max(0, Math.min(base.protein, proteinLeft));
  let goalCalories = calories;
  if (profile.fitnessGoal === "Build Muscle") protein *= 1.15;
  if (profile.fitnessGoal === "Lose Weight") {
    goalCalories *= 0.92;
    protein *= 1.1;
  }

  return {
    calories: Math.round(goalCalories),
    protein,
    carbs: Math.max(0, Math.min(base.carbs, carbsLeft)),
    fats: Math.max(0, Math.min(base.fats, fatsLeft)),
  };
}

function suggestionReason(items, totals, profile, remainingNutrition, kind) {
  const remaining = Number(remainingNutrition?.protein);
  const remainingProtein = Number.isFinite(remaining)
    ? Math.max(0, remaining)
    : profile.dailyProteinTarget;
  if (kind === "protein") {
    return `Provides ${Math.round(totals.protein)}g protein toward ${Math.round(remainingProtein)}g remaining today.`;
  }
  if (kind === "low-calorie") {
    return `${Math.round(totals.calories)} kcal with ${Math.round(totals.protein)}g protein; a lighter option for your ${profile.fitnessGoal.toLowerCase()} goal.`;
  }
  const mainMacro = items.reduce((best, item) =>
    item.protein > best.protein ? item : best
  );
  const source = mainMacro.proteinSource || "food";
  return `${Math.round(totals.calories)} kcal and ${Math.round(totals.protein)}g protein, with ${source} as the main protein source.`;
}

function toSuggestionOption(
  items,
  mealType,
  definition,
  profile,
  remainingNutrition,
  source = "food-catalog",
  title
) {
  const totals = sumNutrition(items);
  const safeItems = items.map((item) => ({
    ...item,
    foodId: String(item.foodId || item.food),
  }));
  const signature = safeItems
    .map((item) => item.foodId)
    .sort()
    .join("|");
  return {
    id: signature,
    title:
      title ||
      safeItems.map((item) => `${item.name} (${item.grams}g)`).join(" + "),
    source,
    mealType,
    foodType: safeItems.some((item) => item.foodType === "Non-Vegetarian")
      ? "Non-Vegetarian"
      : "Vegetarian",
    items: safeItems,
    totals: {
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      fats: Math.round(totals.fats * 10) / 10,
    },
    reason: suggestionReason(
      safeItems,
      totals,
      profile,
      remainingNutrition,
      definition.kind
    ),
  };
}

async function generateSmartMealSuggestions({
  profile,
  remainingNutrition = {},
  recentMeals = [],
  savedMeals = [],
  category,
  excludedFoodIds = [],
  count = 3,
  variationSeed = Date.now(),
  userId = "",
  foodSearch = findFoodsForPlan,
}) {
  validateProfile(profile);
  const definitions = SMART_SUGGESTION_CATEGORIES.filter(
    (definition) => !category || definition.key === category
  );
  if (!definitions.length) {
    throw makeError("Choose a supported meal suggestion category.");
  }

  const foods = await loadCandidateFoods({
    foodPreference: profile.foodPreference || "Both",
    allergies: profile.allergies || [],
    dislikedFoods: profile.dislikedFoods || [],
    foodSearch,
  });
  if (!foods.length) {
    throw makeError(
      "No suitable Indian foods were found in MongoDB. Add foods with nutrition values, ingredients, and meal categories."
    );
  }

  const random = createRandom(
    [
      userId,
      profile.fitnessGoal,
      profile.activityLevel,
      profile.workoutTiming,
      profile.foodPreference,
      variationSeed,
    ].join(":")
  );
  const recentFoodIds = new Set(getIdsFromMeals(recentMeals));
  const recentIngredients = getIngredientsFromMeals(recentMeals);
  const recentProteinSources = getProteinSourcesFromMeals(recentMeals);
  const recentMealNames = new Set(
    recentMeals
      .map((meal) => String(meal.name || meal.title || "").toLowerCase())
      .filter(Boolean)
  );
  const context = {
    recentFoodIds,
    recentIngredients,
    recentProteinSources,
    recentMealNames,
  };
  const excludedIds = new Set(excludedFoodIds.map(String));
  const result = [];
  const suggestionCount = Math.max(1, Math.min(5, Number(count) || 3));

  for (const definition of definitions) {
    const target = getSuggestionTarget(profile, remainingNutrition, definition);
    const candidates = foods.filter(
      (food) =>
        food.mealTypes?.includes(definition.mealType) &&
        !excludedIds.has(foodId(food)) &&
        food.nutrientsPer100g?.calories > 0
    );
    const ranked = candidates.length
      ? buildCombinations(candidates, target, context, random)
      : [];
    const options = [];
    const seenSignatures = new Set();

    for (const entry of ranked) {
      const option = toSuggestionOption(
        entry.items,
        definition.mealType,
        definition,
        profile,
        remainingNutrition,
        "food-catalog"
      );
      if (seenSignatures.has(option.id)) continue;
      seenSignatures.add(option.id);
      options.push({ ...option, score: entry.score });
      if (options.length >= suggestionCount) break;
    }

    const matchingSavedMeals = savedMeals.filter((meal) => {
      if (!Array.isArray(meal.items) || meal.items.length === 0) return false;
      if (definition.kind === "slot") return meal.category === definition.mealType;
      return true;
    });
    for (const meal of matchingSavedMeals) {
      const items = meal.items.map((item) => ({
        ...item,
        foodId: String(item.foodId || item.food),
        proteinSource: item.proteinSource || "plant",
      }));
      if (items.some((item) => excludedIds.has(item.foodId))) continue;
      const option = toSuggestionOption(
        items,
        meal.category || definition.mealType,
        definition,
        profile,
        remainingNutrition,
        "saved-custom-meal",
        meal.title
      );
      if (seenSignatures.has(option.id)) {
        const existingIndex = options.findIndex((entry) => entry.id === option.id);
        if (existingIndex >= 0) {
          options[existingIndex] = {
            ...options[existingIndex],
            title: option.title,
            source: option.source,
          };
        }
      } else {
        seenSignatures.add(option.id);
        const score = scoreItems(items, target, context, random);
        options.push({ ...option, score });
      }
    }

    options.sort((a, b) => a.score - b.score);
    result.push({
      key: definition.key,
      label: definition.key.replace("-", " "),
      options: options.slice(0, suggestionCount).map(({ score, ...option }) => option),
    });
    for (const option of options) {
      for (const item of option.items) {
        context.recentFoodIds.add(String(item.foodId || item.food));
        for (const ingredient of item.ingredients || []) {
          context.recentIngredients.add(String(ingredient).toLowerCase());
        }
        if (item.proteinSource) {
          context.recentProteinSources.add(item.proteinSource);
        }
      }
    }
  }

  if (result.every((entry) => entry.options.length === 0)) {
    throw makeError(
      "No suitable meals fit those categories. Add more tagged Indian food records and try again."
    );
  }
  return result;
}

module.exports = {
  DAYS,
  MEAL_TYPES,
  SLOT_TARGETS,
  isFoodAllowed,
  scaleFood,
  generateWeeklyMealPlan,
  SMART_SUGGESTION_CATEGORIES,
  generateSmartMealSuggestions,
  generatePersonalizedMeals: generateWeeklyMealPlan,
};
