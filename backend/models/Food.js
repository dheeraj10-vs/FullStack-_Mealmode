const mongoose = require("mongoose");

const foodSchema = new mongoose.Schema(
  {
    sourceId: { type: String, trim: true, unique: true, sparse: true },
    name: { type: String, required: true, trim: true, index: true },
    aliases: { type: [String], default: [] },
    category: { type: String, required: true, trim: true },
    region: { type: String, default: "Indian", trim: true },
    imageUrl: { type: String, trim: true, default: "" },
    foodType: {
      type: String,
      enum: ["Vegetarian", "Non-Vegetarian"],
      required: true,
    },
    mealTypes: {
      type: [String],
      enum: [
        "Breakfast",
        "Morning Snack",
        "Lunch",
        "Pre-workout",
        "Post-workout",
        "Evening Snack",
        "Dinner",
      ],
      required: true,
      validate: {
        validator: (mealTypes) => mealTypes.length > 0,
        message: "At least one suitable meal type is required",
      },
    },
    ingredients: {
      type: [String],
      required: true,
      validate: {
        validator: (ingredients) => ingredients.length > 0,
        message: "Food ingredients are required for dietary checks",
      },
    },
    proteinSource: { type: String, default: "plant", trim: true },
    servingSizeGrams: { type: Number, default: 100, min: 1 },
    nutrientsPer100g: {
      calories: { type: Number, required: true, min: 0 },
      protein: { type: Number, required: true, min: 0 },
      carbs: { type: Number, required: true, min: 0 },
      fats: { type: Number, required: true, min: 0 },
      fiber: { type: Number, default: 0, min: 0 },
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: "foods" }
);

foodSchema.index({ isActive: 1, mealTypes: 1, foodType: 1 });

module.exports = mongoose.models.Food || mongoose.model("Food", foodSchema);
