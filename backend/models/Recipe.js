const mongoose = require("mongoose");

const recipeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Recipe title is required"],
      trim: true,
    },
    foodType: {
      type: String,
      enum: ["Vegetarian", "Non-Vegetarian"],
      default: "Vegetarian",
    },
    recipeKind: {
      type: String,
      enum: ["recipe", "custom-meal"],
      default: "recipe",
      index: true,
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
      ],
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
    prepTime: {
      type: Number,
      default: 20,
      min: 1,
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
    ingredients: {
      type: [String],
      default: [],
    },
    instructions: {
      type: String,
      default: "",
      trim: true,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Recipe", recipeSchema);
