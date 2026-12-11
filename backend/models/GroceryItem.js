const mongoose = require("mongoose");

const groceryItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
    },
    quantity: {
      type: String,
      default: "1",
      trim: true,
    },
    category: {
      type: String,
      enum: ["Produce", "Protein", "Dairy", "Grains", "Pantry", "Other"],
      default: "Produce",
    },
    purchased: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GroceryItem", groceryItemSchema);
