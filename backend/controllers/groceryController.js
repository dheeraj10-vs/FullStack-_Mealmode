const GroceryItem = require("../models/GroceryItem");

const getGroceryItems = async (req, res, next) => {
  try {
    const items = await GroceryItem.find({ user: req.user._id }).sort({
      purchased: 1,
      createdAt: -1,
    });
    res.json(items);
  } catch (error) {
    next(error);
  }
};

const createGroceryItem = async (req, res, next) => {
  try {
    const { name, quantity, category } = req.body;
    if (!name) {
      res.status(400);
      return next(new Error("Item name is required"));
    }

    const item = await GroceryItem.create({
      user: req.user._id,
      name,
      quantity: quantity || "1",
      category: category || "Produce",
    });

    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
};

const updateGroceryItem = async (req, res, next) => {
  try {
    const item = await GroceryItem.findById(req.params.id);
    if (!item) {
      res.status(404);
      return next(new Error("Grocery item not found"));
    }
    if (item.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to update this item"));
    }

    const updated = await GroceryItem.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

const deleteGroceryItem = async (req, res, next) => {
  try {
    const item = await GroceryItem.findById(req.params.id);
    if (!item) {
      res.status(404);
      return next(new Error("Grocery item not found"));
    }
    if (item.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error("Not authorized to delete this item"));
    }

    await item.deleteOne();
    res.json({ message: "Grocery item removed" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getGroceryItems,
  createGroceryItem,
  updateGroceryItem,
  deleteGroceryItem,
};
