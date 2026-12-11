const express = require("express");
const router = express.Router();
const {
  getRecipes,
  createRecipe,
  createCustomMeal,
  updateRecipe,
  toggleFavorite,
  deleteRecipe,
} = require("../controllers/recipeController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.route("/").get(getRecipes).post(createRecipe);
router.post("/custom-meal", createCustomMeal);
router.route("/:id").put(updateRecipe).delete(deleteRecipe);
router.patch("/:id/favorite", toggleFavorite);

module.exports = router;
