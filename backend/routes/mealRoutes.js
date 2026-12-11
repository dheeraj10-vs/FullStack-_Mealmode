const express = require("express");
const router = express.Router();
const {
  getMeals,
  createMeal,
  createMealFromFoods,
  updateMeal,
  deleteMeal,
} = require("../controllers/mealController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.route("/").get(getMeals).post(createMeal);
router.post("/from-foods", createMealFromFoods);
router.route("/:id").put(updateMeal).delete(deleteMeal);

module.exports = router;
