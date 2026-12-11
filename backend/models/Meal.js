const mongoose = require("mongoose");

const mealSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Meal name is required"],
      trim: true,
    },
    category: {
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
      default: "Lunch",
    },
    items: [
      {
        food: { type: mongoose.Schema.Types.ObjectId, ref: "Food", required: true },
        name: { type: String, required: true },
        foodType: {
          type: String,
          enum: ["Vegetarian", "Non-Vegetarian"],
          required: true,
        },
        ingredients: { type: [String], default: [] },
        proteinSource: { type: String, default: "plant" },
        grams: { type: Number, required: true, min: 1 },
        calories: { type: Number, required: true, min: 0 },
        protein: { type: Number, required: true, min: 0 },
        carbs: { type: Number, required: true, min: 0 },
        fats: { type: Number, required: true, min: 0 },
      },
    ],
    source: {
      type: String,
      enum: ["manual", "food-builder", "suggestion"],
      default: "manual",
    },
    foodType: {
      type: String,
      enum: ["Vegetarian", "Non-Vegetarian"],
      default: "Vegetarian",
    },
    calories: {
      type: Number,
      required: [true, "Calories are required"],
      min: 0,
    },
    protein: {
      type: Number,
      default: 0,
      min: 0,
    },
    carbs: {
      type: Number,
      default: 0,
      min: 0,
    },
    fats: {
      type: Number,
      default: 0,
      min: 0,
    },
    date: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Meal", mealSchema);
