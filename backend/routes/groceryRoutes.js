const express = require("express");
const router = express.Router();
const {
  getGroceryItems,
  createGroceryItem,
  updateGroceryItem,
  deleteGroceryItem,
} = require("../controllers/groceryController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.route("/").get(getGroceryItems).post(createGroceryItem);
router.route("/:id").put(updateGroceryItem).delete(deleteGroceryItem);

module.exports = router;
