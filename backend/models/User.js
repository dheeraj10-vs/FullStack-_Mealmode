const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },
    age: {
      type: Number,
      required: [true, "Age is required"],
      min: [10, "Age must be at least 10"],
      max: [120, "Age must be at most 120"],
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      required: [true, "Gender is required"],
      default: "male",
    },
    weight: {
      type: Number,
      required: [true, "Weight (kg) is required"],
      min: [20, "Weight must be at least 20 kg"],
      max: [350, "Weight must be at most 350 kg"],
    },
    height: {
      type: Number,
      required: [true, "Height (cm) is required"],
      min: [80, "Height must be at least 80 cm"],
      max: [260, "Height must be at most 260 cm"],
    },
    activityLevel: {
      type: String,
      enum: ["sedentary", "light", "moderate", "active", "very_active"],
      required: [true, "Activity level is required"],
      default: "moderate",
    },
    fitnessGoal: {
      type: String,
      enum: ["Lose Weight", "Maintain", "Build Muscle"],
      default: "Maintain",
    },
    foodPreference: {
      type: String,
      enum: ["Vegetarian", "Non-Vegetarian", "Both"],
      default: "Both",
    },
    workoutTiming: {
      type: String,
      enum: ["morning", "afternoon", "evening", "none"],
      default: "evening",
    },
    allergies: {
      type: [String],
      default: [],
    },
    dislikedFoods: {
      type: [String],
      default: [],
    },
    bmr: {
      type: Number,
      required: true,
    },
    tdee: {
      type: Number,
      required: true,
    },
    dailyCalorieTarget: {
      type: Number,
      required: true,
    },
    dailyProteinTarget: {
      type: Number,
      required: true,
    },
    dailyCarbsTarget: {
      type: Number,
      required: true,
    },
    dailyFatsTarget: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
