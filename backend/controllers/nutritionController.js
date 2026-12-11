const NutritionLog = require("../models/NutritionLog");
const Meal = require("../models/Meal");
const { calculateNutritionProfile } = require("../utils/nutritionCalculator");

const calculateNutritionPreview = (req, res, next) => {
  try {
    const result = calculateNutritionProfile(req.body);
    res.json(result);
  } catch (error) {
    res.status(400);
    next(error);
  }
};

const getNutritionLogs = async (req, res, next) => {
  try {
    const logs = await NutritionLog.find({ user: req.user._id })
      .sort({ date: -1 })
      .limit(14);
    res.json(logs);
  } catch (error) {
    next(error);
  }
};

const upsertNutritionLog = async (req, res, next) => {
  try {
    const { date, calories, protein, carbs, fats, waterIntake } = req.body;
    if (!date) {
      res.status(400);
      return next(new Error("Date is required"));
    }

    const log = await NutritionLog.findOneAndUpdate(
      { user: req.user._id, date },
      {
        user: req.user._id,
        date,
        calories: Number(calories || 0),
        protein: Number(protein || 0),
        carbs: Number(carbs || 0),
        fats: Number(fats || 0),
        waterIntake: Number(waterIntake || 0),
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.json(log);
  } catch (error) {
    next(error);
  }
};

const getWeeklySummary = async (req, res, next) => {
  try {
    const today = new Date();
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }

    const [meals, logs] = await Promise.all([
      Meal.find({ user: req.user._id, date: { $in: dates } }),
      NutritionLog.find({ user: req.user._id, date: { $in: dates } }),
    ]);

    const summary = dates.map((date) => {
      const dayMeals = meals.filter((m) => m.date === date);
      const dayLog = logs.find((l) => l.date === date);

      const mealTotals = dayMeals.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fats: acc.fats + m.fats,
        }),
        { calories: 0, protein: 0, carbs: 0, fats: 0 }
      );

      return {
        date,
        calories: dayLog ? Math.max(dayLog.calories, mealTotals.calories) : mealTotals.calories,
        protein: dayLog ? Math.max(dayLog.protein, mealTotals.protein) : mealTotals.protein,
        carbs: dayLog ? Math.max(dayLog.carbs, mealTotals.carbs) : mealTotals.carbs,
        fats: dayLog ? Math.max(dayLog.fats, mealTotals.fats) : mealTotals.fats,
        waterIntake: dayLog ? dayLog.waterIntake : 0,
      };
    });

    res.json(summary);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  calculateNutritionPreview,
  getNutritionLogs,
  upsertNutritionLog,
  getWeeklySummary,
};
