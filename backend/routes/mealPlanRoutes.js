const express = require("express");
const router = express.Router();
const {
  getMealPlans,
  createMealPlan,
  deleteMealPlan,
  getSmartSuggestions,
  recommendMealsForUser,
  applyRecommendedPlan,
} = require("../controllers/mealPlanController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.route("/").get(getMealPlans).post(createMealPlan);
router.post("/recommend", recommendMealsForUser);
router.post("/suggestions", getSmartSuggestions);
router.post("/apply-recommendations", applyRecommendedPlan);
router.route("/:id").delete(deleteMealPlan);

module.exports = router;
