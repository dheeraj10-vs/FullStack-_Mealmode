const FOOD_PREFERENCES = ["Vegetarian", "Non-Vegetarian", "Both"];

const NON_VEG_TERMS = [
  "egg",
  "eggs",
  "chicken",
  "fish",
  "prawn",
  "shrimp",
  "crab",
  "lobster",
  "mutton",
  "lamb",
  "beef",
  "pork",
  "bacon",
  "ham",
  "sausage",
  "turkey",
  "meat",
  "seafood",
];

function validateFoodPreference(value) {
  if (!FOOD_PREFERENCES.includes(value)) {
    const error = new Error("Food preference must be Vegetarian, Non-Vegetarian, or Both");
    error.status = 400;
    throw error;
  }
  return value;
}

function getPreferenceConflict({ preference, foodType, text = "" }) {
  if (!FOOD_PREFERENCES.includes(preference)) return "Invalid food preference";

  const words = new Set(String(text).toLowerCase().match(/[a-z0-9]+/g) || []);
  const containsNonVeg = NON_VEG_TERMS.some((term) => words.has(term));

  if (preference === "Vegetarian") {
    if (foodType === "Non-Vegetarian" || containsNonVeg) {
      return "Vegetarian preference does not allow eggs, meat, poultry, seafood or fish";
    }
  }

  if (!["Vegetarian", "Non-Vegetarian"].includes(foodType)) {
    return "Food type must be Vegetarian or Non-Vegetarian";
  }
  return null;
}

function hasIngredientMatch(text, exclusions = []) {
  const words = new Set(String(text).toLowerCase().match(/[a-z0-9]+/g) || []);
  return exclusions.some((exclusion) => {
    const terms = String(exclusion || "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) || [];
    return (
      terms.length > 0 &&
      terms.every((term) =>
        Array.from(words).some(
          (word) =>
            word === term ||
            (term.length > 3 && word.startsWith(term)) ||
            (word.length > 3 && term.startsWith(word))
        )
      )
    );
  });
}

function isFoodAllowedForPreference(
  food,
  preference = "Both",
  allergies = [],
  dislikedFoods = []
) {
  const text = [
    food.name,
    food.description,
    food.category,
    food.foodCategory,
    food.aliases,
    ...(Array.isArray(food.ingredients) ? food.ingredients : []),
  ]
    .filter(Boolean)
    .join(" ");

  if (
    getPreferenceConflict({
      preference,
      foodType: food.foodType,
      text,
    })
  ) {
    return false;
  }

  return (
    !hasIngredientMatch(text, allergies) &&
    !hasIngredientMatch(text, dislikedFoods)
  );
}

module.exports = {
  FOOD_PREFERENCES,
  NON_VEG_TERMS,
  validateFoodPreference,
  getPreferenceConflict,
  hasIngredientMatch,
  isFoodAllowedForPreference,
};
