const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { calculateNutritionProfile } = require("../utils/nutritionCalculator");
const { validateFoodPreference } = require("../utils/preferenceValidation");

const formatUserResponse = (user, includeToken = false) => {
  const data = {
    _id: user._id,
    name: user.name,
    email: user.email,
    age: user.age,
    gender: user.gender || "male",
    weight: user.weight,
    height: user.height,
    activityLevel: user.activityLevel || "moderate",
    fitnessGoal: user.fitnessGoal,
    foodPreference: user.foodPreference,
    workoutTiming: user.workoutTiming || "evening",
    allergies: user.allergies || [],
    dislikedFoods: user.dislikedFoods || [],
    bmr: user.bmr,
    tdee: user.tdee,
    dailyCalorieTarget: user.dailyCalorieTarget,
    dailyProteinTarget: user.dailyProteinTarget,
    dailyCarbsTarget: user.dailyCarbsTarget,
    dailyFatsTarget: user.dailyFatsTarget,
  };
  if (includeToken) {
    data.token = generateToken(user._id);
  }
  return data;
};

const registerUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      age,
      gender,
      weight,
      height,
      activityLevel,
      fitnessGoal,
      foodPreference,
      workoutTiming,
      allergies,
      dislikedFoods,
    } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      return next(new Error("Please provide name, email, and password"));
    }

    if (
      age === undefined ||
      age === "" ||
      weight === undefined ||
      weight === "" ||
      height === undefined ||
      height === ""
    ) {
      res.status(400);
      return next(
        new Error("Please enter your real age, weight (kg), and height (cm)")
      );
    }

    if (foodPreference !== undefined) {
      validateFoodPreference(foodPreference);
    }

    const userExists = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (userExists) {
      res.status(400);
      return next(new Error("User already exists with this email"));
    }

    let computed;
    try {
      computed = calculateNutritionProfile({
        age: Number(age),
        gender: gender || "male",
        weight: Number(weight),
        height: Number(height),
        activityLevel: activityLevel || "moderate",
        fitnessGoal: fitnessGoal || "Maintain",
        foodPreference: foodPreference || "Both",
        workoutTiming: workoutTiming || "evening",
      });
    } catch (calcErr) {
      res.status(400);
      return next(calcErr);
    }

    const cleanAllergies = Array.isArray(allergies)
      ? allergies.map((a) => String(a).trim()).filter(Boolean)
      : typeof allergies === "string"
        ? allergies.split(",").map((a) => a.trim()).filter(Boolean)
        : [];

    const user = await User.create({
      name,
      email,
      password,
      age: Number(age),
      gender: gender || "male",
      weight: Number(weight),
      height: Number(height),
      activityLevel: activityLevel || "moderate",
      fitnessGoal: fitnessGoal || "Maintain",
      foodPreference: foodPreference || "Both",
      allergies: cleanAllergies,
      dislikedFoods: Array.isArray(dislikedFoods)
        ? dislikedFoods.map((item) => String(item).trim()).filter(Boolean)
        : typeof dislikedFoods === "string"
          ? dislikedFoods.split(",").map((item) => item.trim()).filter(Boolean)
          : [],
      bmr: computed.bmr,
      tdee: computed.tdee,
      dailyCalorieTarget: computed.dailyCalorieTarget,
      dailyProteinTarget: computed.dailyProteinTarget,
      dailyCarbsTarget: computed.dailyCarbsTarget,
      dailyFatsTarget: computed.dailyFatsTarget,
    });

    res.status(201).json(formatUserResponse(user, true));
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      return next(new Error("Please provide email and password"));
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (user && (await user.matchPassword(password))) {
      // Backfill BMR/TDEE dynamically for any existing database user missing those fields
      if (!user.bmr || !user.tdee) {
        try {
          const computed = calculateNutritionProfile({
            age: user.age,
            gender: user.gender || "male",
            weight: user.weight,
            height: user.height,
            activityLevel: user.activityLevel || "moderate",
            fitnessGoal: user.fitnessGoal,
            foodPreference: user.foodPreference,
          });
          user.bmr = computed.bmr;
          user.tdee = computed.tdee;
          await user.save();
        } catch {
          // Keep login working even if legacy record has incomplete metrics
        }
      }
      res.json(formatUserResponse(user, true));
    } else {
      res.status(401);
      return next(new Error("Invalid email or password"));
    }
  } catch (error) {
    next(error);
  }
};

const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      return next(new Error("User not found"));
    }
    res.json(formatUserResponse(user, false));
  } catch (error) {
    next(error);
  }
};

const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      return next(new Error("User not found"));
    }

    if (req.body.foodPreference !== undefined) {
      validateFoodPreference(req.body.foodPreference);
    }

    const fields = [
      "name",
      "age",
      "gender",
      "weight",
      "height",
      "activityLevel",
      "fitnessGoal",
      "foodPreference",
      "workoutTiming",
    ];

    let biometricChanged = false;
    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field !== "name" && user[field] !== req.body[field]) {
          biometricChanged = true;
        }
        user[field] = req.body[field];
      }
    });

    if (req.body.allergies !== undefined) {
      user.allergies = Array.isArray(req.body.allergies)
        ? req.body.allergies.map((a) => String(a).trim()).filter(Boolean)
        : String(req.body.allergies)
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean);
    }

    if (req.body.dislikedFoods !== undefined) {
      user.dislikedFoods = Array.isArray(req.body.dislikedFoods)
        ? req.body.dislikedFoods.map((item) => String(item).trim()).filter(Boolean)
        : String(req.body.dislikedFoods)
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
    }

    // Recalculate BMR, TDEE, and daily targets dynamically from updated user inputs
    if (biometricChanged || req.body.recalculateTargets) {
      let computed;
      try {
        computed = calculateNutritionProfile({
          age: Number(user.age),
          gender: user.gender || "male",
          weight: Number(user.weight),
          height: Number(user.height),
          activityLevel: user.activityLevel || "moderate",
          fitnessGoal: user.fitnessGoal,
          foodPreference: user.foodPreference,
        });
      } catch (calcErr) {
        res.status(400);
        return next(calcErr);
      }

      user.bmr = computed.bmr;
      user.tdee = computed.tdee;
      user.dailyCalorieTarget = computed.dailyCalorieTarget;
      user.dailyProteinTarget = computed.dailyProteinTarget;
      user.dailyCarbsTarget = computed.dailyCarbsTarget;
      user.dailyFatsTarget = computed.dailyFatsTarget;
    } else {
      const targetFields = [
        "dailyCalorieTarget",
        "dailyProteinTarget",
        "dailyCarbsTarget",
        "dailyFatsTarget",
      ];
      targetFields.forEach((f) => {
        if (req.body[f] !== undefined) {
          user[f] = Number(req.body[f]);
        }
      });
    }

    if (req.body.password) {
      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    res.json(formatUserResponse(updatedUser, true));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
};
