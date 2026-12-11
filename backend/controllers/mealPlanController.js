const mongoose = require("mongoose");
const MealPlan = require("../models/MealPlan");
const Food = require("../models/Food");
const Meal = require("../models/Meal");
const Recipe = require("../models/Recipe");
const {
  DAYS,
  MEAL_TYPES,
  generateWeeklyMealPlan,
  generateSmartMealSuggestions,
  isFoodAllowed,
} = require("../utils/smartMealEngine");
const {
  normalizeFood,
  findFoodsForPlan,
  BUILDER_MEAL_TYPES,
} = require("../utils/indianFoodService");
const { getPreferenceConflict } = require("../utils/preferenceValidation");
const { prepareFoodItems } = require("../utils/mealFoodUtils");

function getMondayDate(date = new Date()) {
  const monday = new Date(date);
  const day = monday.getDay();
  monday.setDate(monday.getDate() - ((day + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const month = String(monday.getMonth() + 1).padStart(2, "0");
  const dateOfMonth = String(monday.getDate()).padStart(2, "0");
  return `${monday.getFullYear()}-${month}-${dateOfMonth}`;
}

function isValidWeekStart(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && date.getDay() === 1;
}

function getProfile(user) {
  return {
    dailyCalorieTarget: Number(user.dailyCalorieTarget),
    dailyProteinTarget: Number(user.dailyProteinTarget),
    dailyCarbsTarget: Number(user.dailyCarbsTarget),
    dailyFatsTarget: Number(user.dailyFatsTarget),
    fitnessGoal: user.fitnessGoal,
    activityLevel: user.activityLevel,
    workoutTiming: user.workoutTiming || "evening",
    foodPreference: user.foodPreference || "Both",
    allergies: user.allergies || [],
    dislikedFoods: user.dislikedFoods || [],
  };
}

const getMealPlans = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.weekStart) {
      if (!isValidWeekStart(req.query.weekStart)) {
        res.status(400);
        return next(new Error("weekStart must be a Monday in YYYY-MM-DD format"));
      }
      filter.$or = [
        { weekStart: req.query.weekStart },
        { weekStart: { $exists: false } },
      ];
    }
    const plans = await MealPlan.find(filter).sort({ day: 1, mealType: 1 });
    res.json(plans);
  } catch (error) {
    next(error);
  }
};

const createMealPlan = async (req, res, next) => {
  try {
    const {
      day,
      mealType,
      title,
      foodType,
      calories,
      protein,
      carbs,
      fats,
      weekStart,
      items,
    } = req.body;

    if (!day || !mealType || (!title && items === undefined)) {
      res.status(400);
      return next(new Error("Day, meal type, and title are required"));
    }
    if (!DAYS.includes(day) || !BUILDER_MEAL_TYPES.includes(mealType)) {
      res.status(400);
      return next(new Error("Choose a supported weekday and meal type"));
    }
    const targetWeek = weekStart || getMondayDate();
    if (!isValidWeekStart(targetWeek)) {
      res.status(400);
      return next(new Error("weekStart must be a Monday in YYYY-MM-DD format"));
    }

    let prepared;
    if (items !== undefined) {
      prepared = await prepareFoodItems({
        items,
        mealType,
        user: req.user,
      });
    } else {
      const conflict = getPreferenceConflict({
        preference: req.user.foodPreference || "Both",
        foodType: foodType || "Vegetarian",
        text: title,
      });
      if (conflict) {
        res.status(400);
        return next(new Error(conflict));
      }
    }

    const existing = await MealPlan.findOne({
      user: req.user._id,
      weekStart: targetWeek,
      day,
      mealType,
    }).select("_id");
    if (existing) {
      res.status(409);
      return next(
        new Error("A planned meal already exists in this slot. Regenerate or remove it first.")
      );
    }

    const plan = await MealPlan.create({
      user: req.user._id,
      weekStart: targetWeek,
      day,
      mealType,
      title: prepared
        ? String(title || "").trim() ||
          prepared.items.map((item) => `${item.name} (${item.grams}g)`).join(" + ")
        : title,
      foodType: prepared ? prepared.foodType : foodType || "Vegetarian",
      calories: prepared ? prepared.totals.calories : Number(calories || 0),
      protein: prepared ? prepared.totals.protein : Number(protein || 0),
      carbs: prepared ? prepared.totals.carbs : Number(carbs || 0),
      fats: prepared ? prepared.totals.fats : Number(fats || 0),
      items: prepared ? prepared.items : [],
    });

    res.status(201).json(plan);
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime()) && formatLocalDate(date) === value;
}

const getSmartSuggestions = async (req, res, next) => {
  try {
    const user = req.user;
    if (
      !user.dailyCalorieTarget ||
      !user.dailyProteinTarget ||
      !user.dailyCarbsTarget ||
      !user.dailyFatsTarget
    ) {
      res.status(400);
      return next(new Error("Set your daily nutrition targets before generating suggestions"));
    }
    if (
      req.body.excludedFoodIds !== undefined &&
      !Array.isArray(req.body.excludedFoodIds)
    ) {
      res.status(400);
      return next(new Error("excludedFoodIds must be a list"));
    }
    if (req.body.date !== undefined && !isValidDateString(req.body.date)) {
      res.status(400);
      return next(new Error("date must be a valid YYYY-MM-DD date"));
    }

    const today = req.body.date || formatLocalDate(new Date());
    const weekAgo = new Date(`${today}T12:00:00`);
    weekAgo.setDate(weekAgo.getDate() - 6);
    const recentStart = formatLocalDate(weekAgo);
    const [todayMeals, recentMeals, savedCustomMeals] = await Promise.all([
      Meal.find({ user: user._id, date: today }).lean(),
      Meal.find({
        user: user._id,
        date: { $gte: recentStart, $lte: today },
      }).lean(),
      Recipe.find({ user: user._id, recipeKind: "custom-meal" }).lean(),
    ]);

    const consumed = todayMeals.reduce(
      (totals, meal) => ({
        calories: totals.calories + Number(meal.calories || 0),
        protein: totals.protein + Number(meal.protein || 0),
        carbs: totals.carbs + Number(meal.carbs || 0),
        fats: totals.fats + Number(meal.fats || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );
    const targets = {
      calories: Number(user.dailyCalorieTarget),
      protein: Number(user.dailyProteinTarget),
      carbs: Number(user.dailyCarbsTarget),
      fats: Number(user.dailyFatsTarget),
    };
    const remainingNutrition = Object.fromEntries(
      Object.entries(targets).map(([key, target]) => [
        key,
        Math.max(0, Math.round((target - consumed[key]) * 10) / 10),
      ])
    );

    const eligibleSavedMeals = [];
    let excludedSavedMealCount = 0;
    for (const recipe of savedCustomMeals) {
      try {
        const prepared = await prepareFoodItems({
          items: recipe.items,
          mealType: recipe.category,
          user,
        });
        eligibleSavedMeals.push({
          ...recipe,
          items: prepared.items.map((item) => ({
            ...item,
            foodId: String(item.food),
          })),
          totals: prepared.totals,
          foodType: prepared.foodType,
        });
      } catch (error) {
        if (error.status === 400) {
          excludedSavedMealCount += 1;
          continue;
        }
        throw error;
      }
    }

    const recommendations = await generateSmartMealSuggestions({
      profile: getProfile(user),
      remainingNutrition,
      recentMeals,
      savedMeals: eligibleSavedMeals,
      category: req.body.category,
      excludedFoodIds: (req.body.excludedFoodIds || []).slice(0, 100),
      count: req.body.count || 3,
      variationSeed: req.body.variationSeed || Date.now(),
      userId: user._id.toString(),
      foodSearch: findFoodsForPlan,
    });
    res.json({
      recommendations,
      consumedToday: consumed,
      remainingNutrition,
      targets,
      excludedSavedMealCount,
    });
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

const deleteMealPlan = async (req, res, next) => {
  try {
    const plan = await MealPlan.findById(req.params.id);
    if (!plan) {
      res.status(404);
      return next(new Error("Meal plan entry not found"));
    }
    if (plan.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to delete this entry"));
    }

    await plan.deleteOne();
    res.json({ message: "Meal plan entry removed" });
  } catch (error) {
    next(error);
  }
};

const recommendMealsForUser = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user.age || !user.weight || !user.height || !user.dailyCalorieTarget) {
      res.status(400);
      return next(
        new Error(
          "Save your age, weight, height, and calorie targets in Profile before generating a plan"
        )
      );
    }

    const scope = req.body.scope || "week";
    const weekStart = req.body.weekStart || getMondayDate();
    if (!isValidWeekStart(weekStart)) {
      res.status(400);
      return next(new Error("weekStart must be a Monday in YYYY-MM-DD format"));
    }

    const existingMeals = await MealPlan.find({
      user: user._id,
      $or: [
        { weekStart },
        { weekStart: { $exists: false } },
      ],
    }).lean();
    const recommendation = await generateWeeklyMealPlan({
      profile: getProfile(user),
      userId: user._id.toString(),
      variationSeed: req.body.variationSeed || Date.now(),
      scope,
      day: req.body.day,
      mealType: req.body.mealType,
      existingMeals,
      foodSearch: findFoodsForPlan,
    });

    res.json({
      weekStart,
      userMetrics: {
        age: user.age,
        gender: user.gender,
        weight: user.weight,
        height: user.height,
        activityLevel: user.activityLevel,
        workoutTiming: user.workoutTiming || "evening",
        fitnessGoal: user.fitnessGoal,
        foodPreference: user.foodPreference || "Both",
        bmr: user.bmr,
        tdee: user.tdee,
        dailyCalorieTarget: user.dailyCalorieTarget,
        dailyProteinTarget: user.dailyProteinTarget,
        dailyCarbsTarget: user.dailyCarbsTarget,
        dailyFatsTarget: user.dailyFatsTarget,
      },
      recommendation,
    });
  } catch (error) {
    if (error.status) res.status(error.status);
    next(error);
  }
};

async function validateAndPrepareMeals(req, day, meals) {
  if (!DAYS.includes(day) || !Array.isArray(meals)) {
    throw new Error("Plan day and meals are required");
  }

  const prepared = [];
  for (const meal of meals) {
    if (!MEAL_TYPES.includes(meal.mealType) || !Array.isArray(meal.items) || !meal.items.length) {
      throw new Error("Each planned meal must have a supported type and food items");
    }

    const ids = meal.items.map((item) => item.foodId || item.fdcId);
    if (ids.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      throw new Error("Plan contains an invalid food record");
    }
    const records = await Food.find({
      _id: { $in: ids },
      isActive: { $ne: false },
    }).lean();
    const byId = new Map(records.map((food) => [String(food._id), food]));
    const items = [];

    for (const item of meal.items) {
      const id = String(item.foodId || item.fdcId);
      const record = byId.get(id);
      if (!record || !record.mealTypes.includes(meal.mealType)) {
        throw new Error("A selected food is no longer available for this meal type");
      }
      const food = normalizeFood(record);
      if (!isFoodAllowed(
        food,
        req.user.foodPreference || "Both",
        req.user.allergies || [],
        req.user.dislikedFoods || []
      )) {
        throw new Error(`The food "${food.description}" conflicts with your dietary preference or allergies`);
      }
      const grams = Number(item.grams);
      if (!Number.isFinite(grams) || grams < 1 || grams > 600) {
        throw new Error("Food portions must be between 1g and 600g");
      }
      const ratio = grams / 100;
      const nutrition = food.nutrientsPer100g;
      items.push({
        food: record._id,
        name: food.description,
        foodType: food.foodType,
        ingredients: food.ingredients,
        grams,
        calories: Math.round(nutrition.calories * ratio),
        protein: Math.round(nutrition.protein * ratio * 10) / 10,
        carbs: Math.round(nutrition.carbs * ratio * 10) / 10,
        fats: Math.round(nutrition.fats * ratio * 10) / 10,
      });
    }

    const totals = items.reduce(
      (total, item) => ({
        calories: total.calories + item.calories,
        protein: total.protein + item.protein,
        carbs: total.carbs + item.carbs,
        fats: total.fats + item.fats,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );
    const foodType = items.some((item) => item.foodType === "Non-Vegetarian")
      ? "Non-Vegetarian"
      : "Vegetarian";
    const conflict = getPreferenceConflict({
      preference: req.user.foodPreference || "Both",
      foodType,
      text: items.flatMap((item) => [item.name, ...item.ingredients]).join(" "),
    });
    if (conflict) throw new Error(conflict);

    const mainItem = [...items].sort((a, b) => b.calories - a.calories)[0];
    prepared.push({
      day,
      mealType: meal.mealType,
      title: items.map((item) => `${item.name} (${item.grams}g)`).join(" + "),
      foodType,
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      fats: Math.round(totals.fats * 10) / 10,
      targetCalories: Number(meal.targetCalories || 0),
      mainFoodId: mainItem.food,
      proteinSource: records.find((food) => String(food._id) === String(mainItem.food))?.proteinSource || "plant",
      items,
    });
  }
  return prepared;
}

const applyRecommendedPlan = async (req, res, next) => {
  try {
    const {
      scope = "week",
      weekStart = getMondayDate(),
      day,
      mealType,
      days = [],
      replaceExisting = false,
    } = req.body;
    if (!Array.isArray(days)) {
      res.status(400);
      return next(new Error("Plan days must be provided as a list"));
    }
    if (!isValidWeekStart(weekStart)) {
      res.status(400);
      return next(new Error("weekStart must be a Monday in YYYY-MM-DD format"));
    }
    if (!["week", "day", "meal"].includes(scope)) {
      res.status(400);
      return next(new Error("Plan scope must be week, day, or meal"));
    }
    if (scope === "week" && days.length !== 7) {
      res.status(400);
      return next(new Error("A complete Monday-to-Sunday plan is required"));
    }
    if (scope !== "week" && !DAYS.includes(day)) {
      res.status(400);
      return next(new Error("A valid weekday is required"));
    }
    if (scope === "meal" && !MEAL_TYPES.includes(mealType)) {
      res.status(400);
      return next(new Error("A valid meal type is required"));
    }

    if (scope !== "week" && days.length !== 1) {
      res.status(400);
      return next(new Error("Regenerating a day or meal requires exactly one day"));
    }
    const selectedDays = days;
    const planDocuments = [];
    for (const dayPlan of selectedDays) {
      if (
        !dayPlan ||
        !DAYS.includes(dayPlan.day) ||
        (scope !== "week" && dayPlan.day !== day)
      ) {
        res.status(400);
        return next(new Error("The generated plan does not match the requested day"));
      }
      if (scope === "week" && dayPlan.day !== DAYS[planDocuments.length / 6]) {
        res.status(400);
        return next(new Error("Weekly plan days must be ordered Monday through Sunday"));
      }
      const selectedMeals =
        scope === "meal"
          ? dayPlan.meals?.filter((meal) => meal.mealType === mealType)
          : dayPlan.meals;
      if (scope === "meal" && selectedMeals?.length !== 1) {
        res.status(400);
        return next(new Error("Generated meal is missing or duplicated"));
      }
      const prepared = await validateAndPrepareMeals(req, dayPlan.day, selectedMeals || []);
      const preparedTypes = new Set(prepared.map((meal) => meal.mealType));
      const hasAllSlots =
        preparedTypes.size === MEAL_TYPES.length &&
        MEAL_TYPES.every((type) => preparedTypes.has(type));
      if (scope === "day" && !hasAllSlots) {
        res.status(400);
        return next(new Error("Regenerated day must contain all six meals"));
      }
      if (scope === "week" && !hasAllSlots) {
        res.status(400);
        return next(new Error("Each day in the weekly plan must contain all six meals"));
      }
      planDocuments.push(...prepared);
    }

    const keys = planDocuments.map(({ day: planDay, mealType: planMealType }) => ({
      user: req.user._id,
      weekStart,
      day: planDay,
      mealType: planMealType,
    }));
    const existing = await MealPlan.find({ $or: keys }).select("_id").lean();
    if (existing.length && !replaceExisting) {
      res.status(409);
      return next(
        new Error("This plan already contains saved entries. Confirm replacement to update only the selected week, day, or meal.")
      );
    }

    const results = await Promise.all(
      planDocuments.map((document) =>
        MealPlan.findOneAndUpdate(
          {
            user: req.user._id,
            weekStart,
            day: document.day,
            mealType: document.mealType,
          },
          { $set: { user: req.user._id, weekStart, ...document } },
          { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        )
      )
    );
    res.status(201).json({ saved: results.length, plans: results });
  } catch (error) {
    if (error.status) res.status(error.status);
    else if (error.message.includes("preference") || error.message.includes("dietary")) {
      res.status(400);
    } else if (error.message.includes("food") || error.message.includes("meal type")) {
      res.status(400);
    }
    next(error);
  }
};

module.exports = {
  getMealPlans,
  createMealPlan,
  getSmartSuggestions,
  deleteMealPlan,
  recommendMealsForUser,
  applyRecommendedPlan,
  getMondayDate,
};
