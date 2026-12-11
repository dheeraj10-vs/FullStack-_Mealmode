const Recipe = require("../models/Recipe");
const { getPreferenceConflict } = require("../utils/preferenceValidation");
const { BUILDER_MEAL_TYPES } = require("../utils/indianFoodService");
const { prepareFoodItems } = require("../utils/mealFoodUtils");

const getRecipes = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.foodType && req.query.foodType !== "Both") {
      filter.foodType = req.query.foodType;
    }
    if (req.query.favorites === "true") {
      filter.isFavorite = true;
    }
    if (req.query.kind === "custom-meal") {
      filter.recipeKind = req.query.kind;
    } else if (req.query.kind === "recipe") {
      filter.$or = [
        { recipeKind: "recipe" },
        { recipeKind: { $exists: false } },
      ];
    }

    const recipes = await Recipe.find(filter).sort({ createdAt: -1 });
    res.json(recipes);
  } catch (error) {
    next(error);
  }
};

const createCustomMeal = async (req, res, next) => {
  try {
    const { title, category, items, isFavorite = false } = req.body;
    if (!BUILDER_MEAL_TYPES.includes(category)) {
      res.status(400);
      return next(new Error("Choose a supported meal category"));
    }
    const prepared = await prepareFoodItems({
      items,
      mealType: category,
      user: req.user,
    });
    const mealTitle =
      String(title || "").trim() ||
      prepared.items.map((item) => item.name).join(" + ");
    const recipe = await Recipe.create({
      user: req.user._id,
      title: mealTitle,
      foodType: prepared.foodType,
      recipeKind: "custom-meal",
      category,
      prepTime: 10,
      calories: prepared.totals.calories,
      protein: prepared.totals.protein,
      carbs: prepared.totals.carbs,
      fats: prepared.totals.fats,
      ingredients: Array.from(
        new Set(prepared.items.flatMap((item) => item.ingredients))
      ),
      instructions: "",
      items: prepared.items,
      isFavorite: Boolean(isFavorite),
    });
    res.status(201).json(recipe);
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

const createRecipe = async (req, res, next) => {
  try {
    const {
      title,
      foodType,
      prepTime,
      calories,
      protein,
      carbs,
      fats,
      ingredients,
      instructions,
    } = req.body;

    if (!title || calories === undefined || !instructions) {
      res.status(400);
      return next(new Error("Title, calories, and instructions are required"));
    }

    const ingredientText = Array.isArray(ingredients)
      ? ingredients.join(" ")
      : String(ingredients || "");
    const conflict = getPreferenceConflict({
      preference: req.user.foodPreference,
      foodType: foodType || "Vegetarian",
      text: `${title} ${ingredientText} ${instructions}`,
    });
    if (conflict) {
      res.status(400);
      return next(new Error(conflict));
    }

    const recipe = await Recipe.create({
      user: req.user._id,
      title,
      foodType: foodType || "Vegetarian",
      prepTime: Number(prepTime || 20),
      calories: Number(calories),
      protein: Number(protein || 0),
      carbs: Number(carbs || 0),
      fats: Number(fats || 0),
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      instructions,
    });

    res.status(201).json(recipe);
  } catch (error) {
    next(error);
  }
};

const updateRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      res.status(404);
      return next(new Error("Recipe not found"));
    }
    if (recipe.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to update this recipe"));
    }
    if (recipe.recipeKind === "custom-meal") {
      res.status(400);
      return next(new Error("Use the meal builder to create a new custom meal"));
    }

    const nextFoodType = req.body.foodType || recipe.foodType;
    const nextTitle = req.body.title || recipe.title;
    const nextIngredients = req.body.ingredients || recipe.ingredients;
    const nextInstructions = req.body.instructions || recipe.instructions;
    const ingredientText = Array.isArray(nextIngredients)
      ? nextIngredients.join(" ")
      : String(nextIngredients || "");
    const conflict = getPreferenceConflict({
      preference: req.user.foodPreference,
      foodType: nextFoodType,
      text: `${nextTitle} ${ingredientText} ${nextInstructions}`,
    });
    if (conflict) {
      res.status(400);
      return next(new Error(conflict));
    }

    const editableFields = [
      "title",
      "foodType",
      "prepTime",
      "calories",
      "protein",
      "carbs",
      "fats",
      "ingredients",
      "instructions",
    ];
    const update = Object.fromEntries(
      editableFields
        .filter((field) => req.body[field] !== undefined)
        .map((field) => [field, req.body[field]])
    );
    const updated = await Recipe.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

const toggleFavorite = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      res.status(404);
      return next(new Error("Recipe not found"));
    }
    if (recipe.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to update this recipe"));
    }

    recipe.isFavorite = !recipe.isFavorite;
    const updated = await recipe.save();
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

const deleteRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      res.status(404);
      return next(new Error("Recipe not found"));
    }
    if (recipe.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to delete this recipe"));
    }

    await recipe.deleteOne();
    res.json({ message: "Recipe removed" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecipes,
  createRecipe,
  createCustomMeal,
  updateRecipe,
  toggleFavorite,
  deleteRecipe,
};
