const express = require("express");
const router = express.Router();
const {
  calculateNutritionPreview,
  getNutritionLogs,
  upsertNutritionLog,
  getWeeklySummary,
} = require("../controllers/nutritionController");
const { protect } = require("../middleware/authMiddleware");

router.post("/calculate", calculateNutritionPreview);

router.use(protect);
router.route("/").get(getNutritionLogs).post(upsertNutritionLog);
router.get("/weekly", getWeeklySummary);

module.exports = router;
