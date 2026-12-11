const Meal = require("../models/Meal");
const { getPreferenceConflict } = require("../utils/preferenceValidation");
const { BUILDER_MEAL_TYPES } = require("../utils/indianFoodService");
const { prepareFoodItems } = require("../utils/mealFoodUtils");

const getMeals = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.date) filter.date = req.query.date;
    if (req.query.foodType && req.query.foodType !== "Both") {
      filter.foodType = req.query.foodType;
    }

    const meals = await Meal.find(filter).sort({ createdAt: -1 });
    res.json(meals);
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

const createMeal = async (req, res, next) => {
  try {
    const { name, category, foodType, calories, protein, carbs, fats, date, notes } =
      req.body;

    if (!name || calories === undefined || !date) {
      res.status(400);
      return next(new Error("Name, calories, and date are required"));
    }

    const conflict = getPreferenceConflict({
      preference: req.user.foodPreference,
      foodType: foodType || "Vegetarian",
      text: `${name} ${notes || ""}`,
    });
    if (conflict) {
      res.status(400);
      return next(new Error(conflict));
    }

    const meal = await Meal.create({
      user: req.user._id,
      name,
      category: category || "Lunch",
      foodType: foodType || "Vegetarian",
      calories: Number(calories),
      protein: Number(protein || 0),
      carbs: Number(carbs || 0),
      fats: Number(fats || 0),
      date,
      notes: notes || "",
    });

    res.status(201).json(meal);
  } catch (error) {
    next(error);
  }
};

const createMealFromFoods = async (req, res, next) => {
  try {
    const { category, date, title, source = "food-builder", items } = req.body;
    if (!BUILDER_MEAL_TYPES.includes(category)) {
      res.status(400);
      return next(new Error("Choose a supported meal category"));
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) {
      res.status(400);
      return next(new Error("A valid meal date is required"));
    }
    if (!["food-builder", "suggestion"].includes(source)) {
      res.status(400);
      return next(new Error("Invalid meal source"));
    }

    const prepared = await prepareFoodItems({
      items,
      mealType: category,
      user: req.user,
    });
    const name =
      String(title || "").trim() ||
      prepared.items.map((item) => `${item.name} (${item.grams}g)`).join(" + ");
    const meal = await Meal.create({
      user: req.user._id,
      name,
      category,
      foodType: prepared.foodType,
      calories: prepared.totals.calories,
      protein: prepared.totals.protein,
      carbs: prepared.totals.carbs,
      fats: prepared.totals.fats,
      date,
      source,
      items: prepared.items,
    });
    res.status(201).json(meal);
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

const updateMeal = async (req, res, next) => {
  try {
    const meal = await Meal.findById(req.params.id);
    if (!meal) {
      res.status(404);
      return next(new Error("Meal not found"));
    }
    if (meal.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to update this meal"));
    }

    const itemBackedMeal = Array.isArray(meal.items) && meal.items.length > 0;
    const nutritionFields = ["foodType", "calories", "protein", "carbs", "fats"];
    if (
      itemBackedMeal &&
      req.body.items === undefined &&
      nutritionFields.some((field) => req.body[field] !== undefined)
    ) {
      res.status(400);
      return next(new Error("Food-backed meal nutrition can only be updated from validated food portions"));
    }
    if (
      itemBackedMeal &&
      req.body.items === undefined &&
      req.body.category !== undefined &&
      req.body.category !== meal.category
    ) {
      res.status(400);
      return next(new Error("Food-backed meal category can only be changed with validated food portions"));
    }

    const nextFoodType = req.body.foodType || meal.foodType;
    const nextName = req.body.name || meal.name;
    const nextNotes = req.body.notes !== undefined ? req.body.notes : meal.notes;
    const nextCategory = req.body.category || meal.category;
    let update = {};
    if (req.body.items !== undefined) {
      const prepared = await prepareFoodItems({
        items: req.body.items,
        mealType: nextCategory,
        user: req.user,
      });
      update = {
        foodType: prepared.foodType,
        calories: prepared.totals.calories,
        protein: prepared.totals.protein,
        carbs: prepared.totals.carbs,
        fats: prepared.totals.fats,
        items: prepared.items,
      };
    } else if (itemBackedMeal) {
      update = {};
    } else {
      const editableFields = [
        "name",
        "category",
        "foodType",
        "calories",
        "protein",
        "carbs",
        "fats",
        "date",
        "notes",
      ];
      update = Object.fromEntries(
        editableFields
          .filter((field) => req.body[field] !== undefined)
          .map((field) => [field, req.body[field]])
      );
    }
    const conflict =
      itemBackedMeal && req.body.items === undefined
        ? null
        : getPreferenceConflict({
            preference: req.user.foodPreference,
            foodType: req.body.items !== undefined ? update.foodType : nextFoodType,
            text: `${nextName} ${nextNotes || ""}`,
          });
    if (conflict) {
      res.status(400);
      return next(new Error(conflict));
    }

    update.name = nextName;
    update.category = nextCategory;
    update.notes = nextNotes;
    if (req.body.date !== undefined) update.date = req.body.date;
    const updated = await Meal.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    res.json(updated);
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

const deleteMeal = async (req, res, next) => {
  try {
    const meal = await Meal.findById(req.params.id);
    if (!meal) {
      res.status(404);
      return next(new Error("Meal not found"));
    }
    if (meal.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to delete this meal"));
    }

    await meal.deleteOne();
    res.json({ message: "Meal removed" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMeals,
  createMeal,
  createMealFromFoods,
  updateMeal,
  deleteMeal,
};
