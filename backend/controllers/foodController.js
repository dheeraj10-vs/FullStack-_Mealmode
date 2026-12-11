const {
  searchIndianFoods,
  getIndianFoodById,
  BUILDER_MEAL_TYPES,
} = require("../utils/indianFoodService");
const { isFoodAllowedForPreference } = require("../utils/preferenceValidation");

const searchFoods = async (req, res, next) => {
  try {
    const {
      q = "",
      pageSize = 18,
      pageNumber = 1,
      mealType,
      foodType,
      region,
      nutritionFilter,
    } = req.query;
    if (String(q).trim().length < 2 && !mealType) {
      res.status(400);
      return next(new Error("Search query must be at least 2 characters unless a meal category is selected"));
    }
    if (mealType && !BUILDER_MEAL_TYPES.includes(mealType)) {
      res.status(400);
      return next(new Error("Choose a supported meal category"));
    }
    if (foodType && !["Vegetarian", "Non-Vegetarian"].includes(foodType)) {
      res.status(400);
      return next(new Error("Choose a supported food type"));
    }
    if (
      region && !["South Indian", "North Indian"].includes(region)
    ) {
      res.status(400);
      return next(new Error("Choose a supported Indian region"));
    }
    if (
      nutritionFilter &&
      !["protein-rich", "low-calorie", "high-carbohydrate"].includes(nutritionFilter)
    ) {
      res.status(400);
      return next(new Error("Choose a supported nutrition filter"));
    }

    const result = await searchIndianFoods({
      query: q,
      pageSize: Number(pageSize),
      pageNumber: Number(pageNumber),
      mealType,
      foodType,
      region,
      nutritionFilter,
      foodPreference: req.user.foodPreference || "Both",
      allergies: req.user.allergies || [],
      dislikedFoods: req.user.dislikedFoods || [],
    });

    res.json(result);
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

const getFoodDetail = async (req, res, next) => {
  try {
    const result = await getIndianFoodById(req.params.fdcId);
    const food = result.food;
    if (!food.isActive) {
      res.status(404);
      return next(new Error("Indian food not found"));
    }
    if (!food.nutritionComplete) {
      res.status(422);
      return next(new Error("Nutrition data is incomplete for this food record"));
    }
    if (
      !isFoodAllowedForPreference(
        food,
        req.user.foodPreference || "Both",
        req.user.allergies || [],
        req.user.dislikedFoods || []
      )
    ) {
      res.status(403);
      return next(new Error("This food conflicts with your dietary preference, allergies, or disliked foods"));
    }
    res.json(result);
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

module.exports = { searchFoods, getFoodDetail };
