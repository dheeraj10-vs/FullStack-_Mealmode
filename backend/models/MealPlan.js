const mongoose = require("mongoose");

const mealPlanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    day: {
      type: String,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      required: true,
    },
    weekStart: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    mealType: {
      type: String,
      enum: [
        "Breakfast",
        "Morning Snack",
        "Lunch",
        "Pre-workout",
        "Post-workout",
        "Evening Snack",
        "Dinner",
        "Snack",
      ],
      required: true,
    },
    title: {
      type: String,
      required: [true, "Meal title is required"],
      trim: true,
    },
    foodType: {
      type: String,
      enum: ["Vegetarian", "Non-Vegetarian"],
      default: "Vegetarian",
    },
    calories: {
      type: Number,
      default: 0,
      min: 0,
    },
    protein: {
      type: Number,
      default: 0,
      min: 0,
    },
    carbs: { type: Number, default: 0, min: 0 },
    fats: { type: Number, default: 0, min: 0 },
    targetCalories: { type: Number, default: 0, min: 0 },
    mainFoodId: { type: mongoose.Schema.Types.ObjectId, ref: "Food" },
    proteinSource: { type: String, default: "" },
    items: [
      {
        food: { type: mongoose.Schema.Types.ObjectId, ref: "Food" },
        name: { type: String, required: true },
        foodType: {
          type: String,
          enum: ["Vegetarian", "Non-Vegetarian"],
          required: true,
        },
        ingredients: { type: [String], default: [] },
        grams: { type: Number, required: true, min: 1 },
        calories: { type: Number, required: true, min: 0 },
        protein: { type: Number, required: true, min: 0 },
        carbs: { type: Number, required: true, min: 0 },
        fats: { type: Number, required: true, min: 0 },
      },
    ],
  },
  { timestamps: true }
);

mealPlanSchema.index(
  { user: 1, weekStart: 1, day: 1, mealType: 1 },
  {
    unique: true,
    partialFilterExpression: { weekStart: { $type: "string" } },
  }
);

module.exports = mongoose.model("MealPlan", mealPlanSchema);
