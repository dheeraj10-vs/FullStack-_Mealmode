const mongoose = require("mongoose");
const Food = require("../models/Food");
const { normalizeFood } = require("./indianFoodService");
const { isFoodAllowed } = require("./smartMealEngine");

function createRequestError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function roundNutrition(value) {
  return Math.round(Number(value) * 10) / 10;
}

async function prepareFoodItems({
  items,
  mealType,
  user,
  FoodModel = Food,
  maxItems = 20,
  maxGrams = 2000,
}) {
  if (!Array.isArray(items) || items.length === 0 || items.length > maxItems) {
    throw createRequestError(
      `Add between 1 and ${maxItems} food items to this meal`
    );
  }

  const ids = items.map((item) => item?.foodId || item?.food || item?._id);
  if (ids.some((id) => !mongoose.Types.ObjectId.isValid(String(id)))) {
    throw createRequestError("A meal contains an invalid MongoDB food record");
  }

  const records = await FoodModel.find({
    _id: { $in: ids },
    isActive: { $ne: false },
  }).lean();
  const foodsById = new Map(
    records.map((record) => [String(record._id), record])
  );
  const prepared = items.map((item, index) => {
    const record = foodsById.get(String(ids[index]));
    if (!record) {
      throw createRequestError("A selected food record is no longer available");
    }

    const food = normalizeFood(record);
    if (!food.nutritionComplete) {
      throw createRequestError(
        `"${food.description}" has incomplete nutrition data and cannot be used`
      );
    }
    if (mealType && !food.mealTypes.includes(mealType) &&
      !(mealType === "Evening Snack" && food.mealTypes.includes("Morning Snack"))) {
      throw createRequestError(
        `"${food.description}" is not tagged for ${mealType}`
      );
    }
    if (
      !isFoodAllowed(
        food,
        user.foodPreference || "Both",
        user.allergies || [],
        user.dislikedFoods || []
      )
    ) {
      throw createRequestError(
        `"${food.description}" conflicts with your dietary preference, allergies, or disliked foods`
      );
    }

    const grams = Number(item.grams);
    if (!Number.isFinite(grams) || grams < 1 || grams > maxGrams) {
      throw createRequestError(`Food quantities must be between 1g and ${maxGrams}g`);
    }
    const ratio = grams / 100;
    const nutrients = food.nutrientsPer100g;
    return {
      food: record._id,
      name: food.description,
      foodType: food.foodType,
      ingredients: food.ingredients,
      proteinSource: food.proteinSource,
      grams: roundNutrition(grams),
      calories: roundNutrition(nutrients.calories * ratio),
      protein: roundNutrition(nutrients.protein * ratio),
      carbs: roundNutrition(nutrients.carbs * ratio),
      fats: roundNutrition(nutrients.fats * ratio),
    };
  });

  const totals = prepared.reduce(
    (result, item) => ({
      calories: result.calories + item.calories,
      protein: result.protein + item.protein,
      carbs: result.carbs + item.carbs,
      fats: result.fats + item.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );
  Object.keys(totals).forEach((key) => {
    totals[key] = roundNutrition(totals[key]);
  });

  const foodType = prepared.some((item) => item.foodType === "Non-Vegetarian")
    ? "Non-Vegetarian"
    : "Vegetarian";
  return { items: prepared, totals, foodType };
}

module.exports = { prepareFoodItems, createRequestError };
