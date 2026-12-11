const express = require("express");
const router = express.Router();
const { searchFoods, getFoodDetail } = require("../controllers/foodController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.get("/search", searchFoods);
router.get("/:fdcId", getFoodDetail);

module.exports = router;
