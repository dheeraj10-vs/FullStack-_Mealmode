const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_ADJUSTMENTS = {
  "Lose Weight": -500,
  Maintain: 0,
  "Build Muscle": 350,
};

function calculateBMR({ age, gender = "male", weight, height }) {
  const w = Number(weight);
  const h = Number(height);
  const a = Number(age);

  if (
    !Number.isFinite(w) ||
    !Number.isFinite(h) ||
    !Number.isFinite(a) ||
    w < 20 ||
    w > 350 ||
    h < 80 ||
    h > 260 ||
    a < 10 ||
    a > 120
  ) {
    throw new Error(
      "Valid age (10-120), weight in kg (20-350), and height in cm (80-260) are required"
    );
  }

  const normalizedGender = String(gender || "male").toLowerCase();
  const offset =
    normalizedGender === "male" ? 5 : normalizedGender === "female" ? -161 : -78;
  const raw = 10 * w + 6.25 * h - 5 * a + offset;
  const bmr = Math.round(raw);

  const offsetText = offset >= 0 ? `+ ${offset}` : `- ${Math.abs(offset)}`;
  return {
    bmr,
    offset,
    formulaText: `BMR = (10 × ${w}) + (6.25 × ${h}) - (5 × ${a}) ${offsetText} = ${bmr} kcal/day`,
  };
}

function calculateTDEE(bmr, activityLevel = "moderate") {
  const multiplier =
    ACTIVITY_MULTIPLIERS[activityLevel] || ACTIVITY_MULTIPLIERS.moderate;
  const tdee = Math.round(bmr * multiplier);
  return {
    tdee,
    multiplier,
    formulaText: `TDEE = ${bmr} × ${multiplier} = ${tdee} kcal/day`,
  };
}

function getMacroRatios({ fitnessGoal = "Maintain", foodPreference = "Both" }) {
  if (fitnessGoal === "Build Muscle") {
    return { protein: 0.32, carbs: 0.43, fats: 0.25 };
  }
  if (fitnessGoal === "Lose Weight") {
    return { protein: 0.32, carbs: 0.38, fats: 0.3 };
  }
  if (foodPreference === "Vegetarian") {
    return { protein: 0.24, carbs: 0.48, fats: 0.28 };
  }
  return { protein: 0.28, carbs: 0.44, fats: 0.28 };
}

function calculateBMI(weightKg, heightCm) {
  const heightM = Number(heightCm) / 100;
  const bmi = Math.round((Number(weightKg) / (heightM * heightM)) * 10) / 10;
  let category = "Normal";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi >= 25 && bmi < 30) category = "Overweight";
  else if (bmi >= 30) category = "Obese";
  return { value: bmi, category };
}

function calculateNutritionProfile({
  age,
  gender = "male",
  weight,
  height,
  activityLevel = "moderate",
  fitnessGoal = "Maintain",
  foodPreference = "Both",
}) {
  const bmrResult = calculateBMR({ age, gender, weight, height });
  const tdeeResult = calculateTDEE(bmrResult.bmr, activityLevel);

  const goalAdjustment =
    GOAL_ADJUSTMENTS[fitnessGoal] !== undefined ? GOAL_ADJUSTMENTS[fitnessGoal] : 0;
  const safetyFloor = String(gender).toLowerCase() === "female" ? 1200 : 1500;
  const dailyCalorieTarget = Math.max(
    safetyFloor,
    tdeeResult.tdee + goalAdjustment
  );

  const ratios = getMacroRatios({ fitnessGoal, foodPreference });
  const dailyProteinTarget = Math.round((dailyCalorieTarget * ratios.protein) / 4);
  const dailyCarbsTarget = Math.round((dailyCalorieTarget * ratios.carbs) / 4);
  const dailyFatsTarget = Math.round((dailyCalorieTarget * ratios.fats) / 9);

  return {
    bmr: bmrResult.bmr,
    tdee: tdeeResult.tdee,
    activityMultiplier: tdeeResult.multiplier,
    goalAdjustment,
    dailyCalorieTarget,
    dailyProteinTarget,
    dailyCarbsTarget,
    dailyFatsTarget,
    bmi: calculateBMI(weight, height),
    bmrFormula: bmrResult.formulaText,
    tdeeFormula: tdeeResult.formulaText,
  };
}

module.exports = {
  ACTIVITY_MULTIPLIERS,
  GOAL_ADJUSTMENTS,
  calculateBMR,
  calculateTDEE,
  calculateNutritionProfile,
};
