const indianFoods = [
  { id: "in-poha", name: "Vegetable Poha", category: "Indian Breakfast", foodType: "Vegetarian", calories: 150, protein: 4, carbs: 28, fats: 3, portions: [["1 bowl", 180]], aliases: ["poha", "flattened rice", "aval"] },
  { id: "in-idli", name: "Idli", category: "South Indian", foodType: "Vegetarian", calories: 158, protein: 5.5, carbs: 32, fats: 1, portions: [["2 idli", 120]], aliases: ["idli", "steamed rice cake"] },
  { id: "in-sambar", name: "Sambar", category: "South Indian", foodType: "Vegetarian", calories: 82, protein: 4.5, carbs: 12, fats: 2, portions: [["1 bowl", 200]], aliases: ["sambar", "samber"] },
  { id: "in-dosa", name: "Plain Dosa", category: "South Indian", foodType: "Vegetarian", calories: 168, protein: 4, carbs: 30, fats: 3.5, portions: [["1 dosa", 100]], aliases: ["dosa", "dosai"] },
  { id: "in-masala-dosa", name: "Masala Dosa", category: "South Indian", foodType: "Vegetarian", calories: 210, protein: 5, carbs: 34, fats: 7, portions: [["1 dosa", 150]], aliases: ["masala dosa", "potato dosa"] },
  { id: "in-upma", name: "Vegetable Upma", category: "Indian Breakfast", foodType: "Vegetarian", calories: 192, protein: 5, carbs: 30, fats: 6, portions: [["1 bowl", 180]], aliases: ["upma", "rava upma", "semolina"] },
  { id: "in-dhokla", name: "Khaman Dhokla", category: "Gujarati", foodType: "Vegetarian", calories: 152, protein: 6, carbs: 25, fats: 4, portions: [["4 pieces", 120]], aliases: ["dhokla", "khaman"] },
  { id: "in-aaloo-paratha", name: "Aloo Paratha", category: "North Indian", foodType: "Vegetarian", calories: 260, protein: 6, carbs: 38, fats: 9, portions: [["1 paratha", 120]], aliases: ["aloo paratha", "potato paratha"] },
  { id: "in-paneer-paratha", name: "Paneer Paratha", category: "North Indian", foodType: "Vegetarian", calories: 300, protein: 12, carbs: 35, fats: 12, portions: [["1 paratha", 150]], aliases: ["paneer paratha", "cottage cheese paratha"] },
  { id: "in-oats", name: "Vegetable Masala Oats", category: "Indian Breakfast", foodType: "Vegetarian", calories: 130, protein: 5, carbs: 21, fats: 3, portions: [["1 bowl", 200]], aliases: ["oats", "masala oats", "porridge"] },
  { id: "in-roti", name: "Whole Wheat Chapati", category: "Indian Bread", foodType: "Vegetarian", calories: 120, protein: 4, carbs: 24, fats: 1.5, portions: [["1 roti", 40]], aliases: ["roti", "chapati", "phulka"] },
  { id: "in-brown-rice", name: "Steamed Brown Rice", category: "Indian Rice", foodType: "Vegetarian", calories: 123, protein: 2.7, carbs: 25.6, fats: 1, portions: [["1 bowl", 150]], aliases: ["brown rice", "rice"] },
  { id: "in-jeera-rice", name: "Jeera Rice", category: "Indian Rice", foodType: "Vegetarian", calories: 145, protein: 3, carbs: 28, fats: 3, portions: [["1 bowl", 180]], aliases: ["jeera rice", "cumin rice"] },
  { id: "in-pulao", name: "Vegetable Pulao", category: "Indian Rice", foodType: "Vegetarian", calories: 160, protein: 4, carbs: 30, fats: 3.5, portions: [["1 bowl", 180]], aliases: ["pulao", "pilaf", "veg pulao"] },
  { id: "in-khichdi", name: "Moong Dal Khichdi", category: "Indian Comfort Food", foodType: "Vegetarian", calories: 112, protein: 5, carbs: 18, fats: 2.5, portions: [["1 bowl", 200]], aliases: ["khichdi", "kichidi", "moong dal"] },
  { id: "in-dal-tadka", name: "Dal Tadka", category: "North Indian", foodType: "Vegetarian", calories: 135, protein: 7, carbs: 18, fats: 4, portions: [["1 bowl", 180]], aliases: ["dal", "dal tadka", "yellow dal"] },
  { id: "in-dal-makhani", name: "Dal Makhani", category: "North Indian", foodType: "Vegetarian", calories: 180, protein: 8, carbs: 20, fats: 8, portions: [["1 bowl", 180]], aliases: ["dal makhani", "black lentils"] },
  { id: "in-chole", name: "Chole", category: "North Indian", foodType: "Vegetarian", calories: 164, protein: 8, carbs: 27, fats: 3.5, portions: [["1 bowl", 180]], aliases: ["chole", "chana masala", "chickpeas"] },
  { id: "in-rajma", name: "Rajma Curry", category: "North Indian", foodType: "Vegetarian", calories: 149, protein: 7.5, carbs: 23, fats: 3.5, portions: [["1 bowl", 180]], aliases: ["rajma", "kidney beans"] },
  { id: "in-paneer-bhurji", name: "Paneer Bhurji", category: "North Indian", foodType: "Vegetarian", calories: 220, protein: 15, carbs: 7, fats: 16, portions: [["1 bowl", 150]], aliases: ["paneer bhurji", "scrambled paneer", "cottage cheese"] },
  { id: "in-paneer-tikka", name: "Paneer Tikka", category: "North Indian", foodType: "Vegetarian", calories: 210, protein: 18, carbs: 8, fats: 13, portions: [["6 pieces", 150]], aliases: ["paneer tikka", "tikka paneer"] },
  { id: "in-paneer-curry", name: "Paneer Curry", category: "North Indian", foodType: "Vegetarian", calories: 190, protein: 11, carbs: 9, fats: 13, portions: [["1 bowl", 180]], aliases: ["paneer curry", "paneer masala", "cottage cheese curry"] },
  { id: "in-palak-paneer", name: "Palak Paneer", category: "North Indian", foodType: "Vegetarian", calories: 205, protein: 12, carbs: 10, fats: 14, portions: [["1 bowl", 180]], aliases: ["palak paneer", "spinach paneer"] },
  { id: "in-mix-veg", name: "Mixed Vegetable Curry", category: "Indian Curry", foodType: "Vegetarian", calories: 92, protein: 3, carbs: 12, fats: 4, portions: [["1 bowl", 180]], aliases: ["mixed vegetables", "vegetable curry", "sabzi"] },
  { id: "in-baingan-bharta", name: "Baingan Bharta", category: "North Indian", foodType: "Vegetarian", calories: 78, protein: 2.5, carbs: 9, fats: 4, portions: [["1 bowl", 180]], aliases: ["baingan bharta", "eggplant curry", "aubergine"] },
  { id: "in-bhindi", name: "Bhindi Masala", category: "North Indian", foodType: "Vegetarian", calories: 88, protein: 2.5, carbs: 10, fats: 4.5, portions: [["1 bowl", 150]], aliases: ["bhindi", "okra"] },
  { id: "in-aloo-gobi", name: "Aloo Gobi", category: "North Indian", foodType: "Vegetarian", calories: 98, protein: 3, carbs: 15, fats: 3.5, portions: [["1 bowl", 180]], aliases: ["aloo gobi", "potato cauliflower"] },
  { id: "in-palak", name: "Palak Sabzi", category: "North Indian", foodType: "Vegetarian", calories: 65, protein: 4, carbs: 7, fats: 3, portions: [["1 bowl", 180]], aliases: ["palak", "spinach"] },
  { id: "in-curd", name: "Plain Curd", category: "Dairy", foodType: "Vegetarian", calories: 60, protein: 3.5, carbs: 4.7, fats: 3.2, portions: [["1 bowl", 150]], aliases: ["curd", "dahi", "yogurt"] },
  { id: "in-buttermilk", name: "Masala Chaas", category: "Indian Drink", foodType: "Vegetarian", calories: 25, protein: 1.2, carbs: 3, fats: 1, portions: [["1 glass", 250]], aliases: ["chaas", "buttermilk", "lassi"] },
  { id: "in-sprouts", name: "Moong Sprouts Salad", category: "Indian Salad", foodType: "Vegetarian", calories: 95, protein: 7, carbs: 16, fats: 1, portions: [["1 bowl", 180]], aliases: ["sprouts", "moong sprouts", "salad"] },
  { id: "in-fruit-bowl", name: "Mixed Seasonal Fruit Bowl", category: "Indian Fruit", foodType: "Vegetarian", calories: 50, protein: 1, carbs: 12, fats: 0.2, portions: [["1 bowl", 200]], aliases: ["fruit", "fruits", "fruit bowl", "apple", "banana"] },
  { id: "in-egg-bhurji", name: "Egg Bhurji", category: "Indian Egg", foodType: "Non-Vegetarian", calories: 190, protein: 13, carbs: 4, fats: 13, portions: [["2 eggs", 150]], aliases: ["egg bhurji", "scrambled egg", "eggs"] },
  { id: "in-boiled-eggs", name: "Boiled Eggs", category: "Indian Egg", foodType: "Non-Vegetarian", calories: 155, protein: 13, carbs: 1.1, fats: 11, portions: [["2 eggs", 100]], aliases: ["boiled eggs", "egg", "eggs"] },
  { id: "in-chicken-curry", name: "Chicken Curry", category: "Indian Curry", foodType: "Non-Vegetarian", calories: 165, protein: 19, carbs: 5, fats: 8, portions: [["1 bowl", 180]], aliases: ["chicken curry", "chicken"] },
  { id: "in-chicken-tikka", name: "Chicken Tikka", category: "Indian Grill", foodType: "Non-Vegetarian", calories: 180, protein: 23, carbs: 5, fats: 8, portions: [["6 pieces", 150]], aliases: ["chicken tikka", "tandoori chicken"] },
  { id: "in-chicken-rice", name: "Chicken Rice Bowl", category: "Indian Rice", foodType: "Non-Vegetarian", calories: 175, protein: 14, carbs: 22, fats: 4, portions: [["1 bowl", 250]], aliases: ["chicken rice", "chicken bowl"] },
  { id: "in-fish-curry", name: "Indian Fish Curry", category: "Indian Curry", foodType: "Non-Vegetarian", calories: 145, protein: 16, carbs: 6, fats: 7, portions: [["1 bowl", 180]], aliases: ["fish curry", "fish"] },
  { id: "in-fish-fry", name: "Masala Fish Fry", category: "Indian Seafood", foodType: "Non-Vegetarian", calories: 210, protein: 20, carbs: 4, fats: 13, portions: [["2 pieces", 150]], aliases: ["fish fry", "fried fish"] },
  { id: "in-prawn-curry", name: "Prawn Curry", category: "Indian Seafood", foodType: "Non-Vegetarian", calories: 155, protein: 17, carbs: 7, fats: 7, portions: [["1 bowl", 180]], aliases: ["prawn curry", "prawns", "shrimp"] },
  { id: "in-mutton-curry", name: "Mutton Curry", category: "Indian Curry", foodType: "Non-Vegetarian", calories: 235, protein: 18, carbs: 6, fats: 16, portions: [["1 bowl", 180]], aliases: ["mutton curry", "mutton", "lamb"] },
  { id: "in-biryani", name: "Chicken Dum Biryani", category: "Indian Rice", foodType: "Non-Vegetarian", calories: 210, protein: 10, carbs: 29, fats: 6, portions: [["1 bowl", 250]], aliases: ["chicken biryani", "biryani", "chicken dum biryani"] },
  { id: "in-veg-biryani", name: "Vegetable Biryani", category: "Indian Rice", foodType: "Vegetarian", calories: 168, protein: 4.5, carbs: 31, fats: 3.5, portions: [["1 bowl", 250]], aliases: ["vegetable biryani", "veg biryani", "biryani"] },
  { id: "in-soy-chunks", name: "Soy Chunk Curry", category: "Protein", foodType: "Vegetarian", calories: 135, protein: 15, carbs: 12, fats: 3, portions: [["1 bowl", 180]], aliases: ["soy", "soya", "soy chunks", "soyabean"] },
  { id: "in-moongdal", name: "Moong Dal", category: "Indian Lentils", foodType: "Vegetarian", calories: 106, protein: 7, carbs: 18, fats: 1, portions: [["1 bowl", 180]], aliases: ["moong dal", "green gram"] },
  { id: "in-masoor-dal", name: "Masoor Dal", category: "Indian Lentils", foodType: "Vegetarian", calories: 116, protein: 8, carbs: 20, fats: 1.2, portions: [["1 bowl", 180]], aliases: ["masoor dal", "red lentils"] },
  { id: "in-peanut", name: "Roasted Peanuts", category: "Indian Snack", foodType: "Vegetarian", calories: 567, protein: 25.8, carbs: 16.1, fats: 49.2, portions: [["1 handful", 30]], aliases: ["peanuts", "groundnuts"] },
  { id: "in-almonds", name: "Almonds", category: "Indian Nuts", foodType: "Vegetarian", calories: 579, protein: 21.2, carbs: 21.6, fats: 49.9, portions: [["10 almonds", 14]], aliases: ["almonds", "badam"] },
  { id: "in-walnuts", name: "Walnuts", category: "Indian Nuts", foodType: "Vegetarian", calories: 654, protein: 15.2, carbs: 13.7, fats: 65.2, portions: [["5 pieces", 15]], aliases: ["walnuts", "akhrot"] },
  { id: "in-appam", name: "Kerala Appam", category: "Kerala", foodType: "Vegetarian", calories: 120, protein: 2.5, carbs: 25, fats: 1.2, portions: [["2 appam", 120]], aliases: ["appam", "palappam"] },
  { id: "in-pesarattu", name: "Pesarattu", category: "Andhra Pradesh", foodType: "Vegetarian", calories: 165, protein: 8, carbs: 26, fats: 3, portions: [["1 pesarattu", 120]], aliases: ["pesarattu", "green gram dosa", "moong dosa"] },
  { id: "in-pongal", name: "Ven Pongal", category: "Tamil Nadu", foodType: "Vegetarian", calories: 145, protein: 4.5, carbs: 25, fats: 3.5, portions: [["1 bowl", 180]], aliases: ["pongal", "ven pongal"] },
  { id: "in-misal-pav", name: "Maharashtrian Misal Pav", category: "Maharashtra", foodType: "Vegetarian", calories: 190, protein: 8, carbs: 29, fats: 5, portions: [["1 serving", 220]], aliases: ["misal pav", "misal", "usal"] },
  { id: "in-thepla", name: "Gujarati Methi Thepla", category: "Gujarat", foodType: "Vegetarian", calories: 260, protein: 7, carbs: 39, fats: 8, portions: [["2 thepla", 120]], aliases: ["thepla", "methi thepla"] },
  { id: "in-handvo", name: "Gujarati Handvo", category: "Gujarat", foodType: "Vegetarian", calories: 180, protein: 7, carbs: 25, fats: 6, portions: [["1 slice", 120]], aliases: ["handvo", "handva"] },
  { id: "in-dal-baati", name: "Rajasthani Dal Baati", category: "Rajasthan", foodType: "Vegetarian", calories: 235, protein: 9, carbs: 34, fats: 7, portions: [["1 serving", 180]], aliases: ["dal baati", "dal bati churma"] },
  { id: "in-litti", name: "Bihari Litti Chokha", category: "Bihar", foodType: "Vegetarian", calories: 220, protein: 8, carbs: 32, fats: 7, portions: [["2 litti with chokha", 180]], aliases: ["litti chokha", "litti", "chokha"] },
  { id: "in-sarson-saag", name: "Punjabi Sarson ka Saag", category: "Punjab", foodType: "Vegetarian", calories: 115, protein: 5, carbs: 12, fats: 6, portions: [["1 bowl", 180]], aliases: ["sarson ka saag", "mustard greens"] },
  { id: "in-dalma", name: "Odia Dalma", category: "Odisha", foodType: "Vegetarian", calories: 125, protein: 6, carbs: 19, fats: 3, portions: [["1 bowl", 180]], aliases: ["dalma", "odiya dalma"] },
  { id: "in-bengali-fish", name: "Bengali Mustard Fish Curry", category: "West Bengal", foodType: "Non-Vegetarian", calories: 155, protein: 18, carbs: 5, fats: 7, portions: [["1 bowl", 180]], aliases: ["bengali fish curry", "shorshe mach", "mustard fish"] },
  { id: "in-goan-fish", name: "Goan Fish Curry", category: "Goa", foodType: "Non-Vegetarian", calories: 165, protein: 17, carbs: 7, fats: 8, portions: [["1 bowl", 180]], aliases: ["goan fish curry", "fish curry"] },
  { id: "in-meduvada", name: "Medu Vada", category: "South Indian", foodType: "Vegetarian", calories: 250, protein: 7, carbs: 31, fats: 11, portions: [["2 vada", 100]], aliases: ["medu vada", "urad dal vada"] },
  { id: "in-sattu", name: "Bihari Sattu Drink", category: "Bihar", foodType: "Vegetarian", calories: 155, protein: 10, carbs: 25, fats: 2, portions: [["1 glass", 250]], aliases: ["sattu", "sattu sharbat", "roasted gram flour"] },
  { id: "in-roasted-chana", name: "Roasted Chana", category: "Indian Snack", foodType: "Vegetarian", calories: 369, protein: 22, carbs: 58, fats: 6, portions: [["1 handful", 30]], aliases: ["roasted chana", "bhuna chana", "roasted chickpeas"] },
  { id: "in-soya-dry", name: "Dry Soya Chunks", category: "Protein", foodType: "Vegetarian", calories: 345, protein: 52, carbs: 33, fats: 0.5, portions: [["30g dry", 30]], aliases: ["soya chunks", "soy chunks", "textured vegetable protein"] },
  { id: "in-tofu-tikka", name: "Tofu Tikka", category: "Indian Grill", foodType: "Vegetarian", calories: 155, protein: 15, carbs: 7, fats: 8, portions: [["6 pieces", 150]], aliases: ["tofu", "tofu tikka", "soy paneer"] },
  { id: "in-hung-curd", name: "Hung Curd", category: "Dairy", foodType: "Vegetarian", calories: 90, protein: 10, carbs: 4, fats: 4, portions: [["1 bowl", 150]], aliases: ["hung curd", "greek yogurt", "strained yogurt"] },
  { id: "in-roasted-chicken", name: "Tandoori Chicken Breast", category: "Punjab", foodType: "Non-Vegetarian", calories: 165, protein: 30, carbs: 2, fats: 4, portions: [["1 serving", 150]], aliases: ["tandoori chicken", "chicken breast", "grilled chicken"] },
  { id: "in-grilled-fish", name: "Indian Grilled Fish", category: "Indian Seafood", foodType: "Non-Vegetarian", calories: 145, protein: 26, carbs: 1, fats: 5, portions: [["1 fillet", 150]], aliases: ["grilled fish", "fish fillet"] },
];

const Food = require("../models/Food");
const { isFoodAllowedForPreference } = require("./preferenceValidation");

const MEAL_TYPES = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Pre-workout",
  "Post-workout",
  "Dinner",
];

const BUILDER_MEAL_TYPES = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Pre-workout",
  "Post-workout",
  "Evening Snack",
  "Dinner",
];

function getSeedMealTypes(food) {
  const text = `${food.name} ${food.category} ${food.aliases.join(" ")}`.toLowerCase();
  const types = new Set();
  const snackLike = /fruit|nut|almond|walnut|peanut|snack|sprout|curd|chaas|buttermilk|sattu|roasted chana|hung curd|yogurt/.test(text);
  const breakfastLike =
    /breakfast|south indian|poha|idli|dosa|upma|paratha|dhokla|oats|pongal|uttapam|pesarattu|appam|thepla|handvo|sattu/.test(text);

  if (breakfastLike) types.add("Breakfast");
  if (snackLike || /egg|boiled|handvo/.test(text)) types.add("Morning Snack");
  if (snackLike || /snack|roasted chana|fruit/.test(text)) {
    types.add("Evening Snack");
  }
  if (!snackLike) {
    types.add("Lunch");
    types.add("Dinner");
  }
  if (/fruit|poha|idli|dosa|rice|roti|chapati|oats|upma|sattu|chana/.test(text)) {
    types.add("Pre-workout");
  }
  if (/dal|paneer|soy|tofu|chicken|fish|prawn|mutton|egg|curd|sprout|chickpea|chole|rajma|sattu|roasted chana|yogurt/.test(text)) {
    types.add("Post-workout");
  }

  return Array.from(types);
}

function toSeedFood(food) {
  const text = `${food.name} ${food.aliases.join(" ")}`.toLowerCase();
  const proteinSource =
    /chicken/.test(text) ? "chicken"
      : /fish|prawn|shrimp/.test(text) ? "seafood"
        : /mutton|lamb/.test(text) ? "red-meat"
          : /egg/.test(text) ? "egg"
            : /paneer|curd|dairy/.test(text) ? "dairy"
              : /soy/.test(text) ? "soy"
                : /dal|lentil|chole|chickpea|rajma|sprout/.test(text) ? "legume"
                  : "plant";
  return {
    sourceId: food.id,
    name: food.name,
    aliases: food.aliases,
    category: food.category,
    region: food.category,
    imageUrl: food.imageUrl || "",
    foodType: food.foodType,
    mealTypes: getSeedMealTypes(food),
    ingredients: [food.name, ...food.aliases],
    proteinSource,
    servingSizeGrams: food.portions?.[0]?.[1] || 100,
    nutrientsPer100g: {
      calories: Number(food.calories),
      protein: Number(food.protein),
      carbs: Number(food.carbs),
      fats: Number(food.fats),
      fiber: Number(food.fiber || 0),
    },
    isActive: true,
  };
}

function hasCompleteNutrition(food) {
  const nested = food.nutrientsPer100g || {};
  const hasCompleteSet = (nutrients) =>
    ["calories", "protein", "carbs", "fats"].every(
      (key) =>
        nutrients[key] !== undefined &&
        nutrients[key] !== null &&
        Number.isFinite(Number(nutrients[key])) &&
        Number(nutrients[key]) >= 0
    );
  return hasCompleteSet(nested) || hasCompleteSet(food);
}

function normalizeFood(food) {
  const nutrients = food.nutrientsPer100g || {};
  const id = food._id ? String(food._id) : food.id || food.sourceId;
  return {
    fdcId: id,
    description: food.name || food.description || "Unknown food",
    brandOwner: "",
    dataType: "Indian Food Catalog",
    foodCategory: food.category || food.foodCategory || "",
    region: food.region || food.category || "Indian",
    imageUrl: food.imageUrl || "",
    foodType: food.foodType,
    aliases: Array.isArray(food.aliases)
      ? food.aliases.join(" ")
      : String(food.aliases || ""),
    isActive: food.isActive !== false,
    ingredients: food.ingredients || [],
    mealTypes: food.mealTypes || [],
    proteinSource: food.proteinSource || "plant",
    nutrientsPer100g: {
      calories: Number(nutrients.calories ?? food.calories ?? 0),
      protein: Number(nutrients.protein ?? food.protein ?? 0),
      carbs: Number(nutrients.carbs ?? food.carbs ?? 0),
      fats: Number(nutrients.fats ?? food.fats ?? 0),
      fiber: Number(nutrients.fiber ?? food.fiber ?? 0),
    },
    nutritionComplete: hasCompleteNutrition(food),
    portions: food.portions || [
      {
        id: `${id}-serving`,
        label: `1 serving (${food.servingSizeGrams || 100}g)`,
        gramWeight: Number(food.servingSizeGrams || 100),
      },
    ],
  };
}

async function searchIndianFoods(
  {
    query = "",
    pageSize = 18,
    pageNumber = 1,
    mealType,
    foodType: requestedFoodType,
    region,
    nutritionFilter,
    foodPreference = "Both",
    allergies = [],
    dislikedFoods = [],
  } = {},
  FoodModel = Food
) {
  const cleanQuery = String(query).trim().toLowerCase();
  const filter = { isActive: { $ne: false } };
  if (mealType) {
    filter.mealTypes =
      mealType === "Evening Snack"
        ? { $in: ["Evening Snack", "Morning Snack"] }
        : mealType;
  }
  const rawFoods = await FoodModel.find(filter)
    .limit(5000)
    .lean();
  const words = cleanQuery.split(/\s+/).filter(Boolean);
  const resultPageSize = Math.min(100, Math.max(1, Number(pageSize) || 18));
  const resultPageNumber = Math.max(1, Number(pageNumber) || 1);
  const filteredMatches = rawFoods
    .map((rawFood) => {
      const food = normalizeFood(rawFood);
      const haystack = `${food.description} ${food.foodCategory} ${food.aliases} ${food.ingredients.join(" ")}`.toLowerCase();
      const score = words.reduce((sum, word) => sum + (haystack.includes(word) ? 1 : 0), 0);
      return { food, score };
    })
    .filter(({ food, score }) =>
      (!cleanQuery || score > 0) &&
      food.ingredients.length > 0 &&
      food.nutritionComplete &&
      food.nutrientsPer100g.calories > 0 &&
      (!requestedFoodType || food.foodType === requestedFoodType) &&
      (!region || `${food.region} ${food.foodCategory}`.toLowerCase().includes(String(region).toLowerCase())) &&
      (!mealType || food.mealTypes.includes(mealType) ||
        (mealType === "Evening Snack" && food.mealTypes.includes("Morning Snack"))) &&
      (!nutritionFilter ||
        (nutritionFilter === "protein-rich" && food.nutrientsPer100g.protein >= 15) ||
        (nutritionFilter === "low-calorie" && food.nutrientsPer100g.calories <= 150) ||
        (nutritionFilter === "high-carbohydrate" && food.nutrientsPer100g.carbs >= 25)) &&
      isFoodAllowedForPreference(
        food,
        foodPreference,
        allergies,
        dislikedFoods
      )
    )
    .sort((a, b) => b.score - a.score);
  const matches = filteredMatches.slice(
    (resultPageNumber - 1) * resultPageSize,
    resultPageNumber * resultPageSize
  );
  const foods = matches.map(({ food }) => food);
  return {
    query: cleanQuery,
    totalHits: filteredMatches.length,
    source: "indian",
    foods,
  };
}

async function getIndianFoodById(id, FoodModel = Food) {
  const food = await FoodModel.findById(id).lean();
  if (!food) {
    const error = new Error("Indian food not found");
    error.status = 404;
    throw error;
  }
  return { food: normalizeFood(food), source: "indian" };
}

async function seedIndianFoods(FoodModel = Food) {
  const operations = indianFoods
    .map(toSeedFood)
    .filter((food) => food.mealTypes.length > 0)
    .map((food) => {
      const { mealTypes, ...newFood } = food;
      return {
        updateOne: {
          filter: { sourceId: food.sourceId },
          update: {
            $setOnInsert: newFood,
            $addToSet: { mealTypes: { $each: mealTypes } },
          },
          upsert: true,
        },
      };
    });
  return FoodModel.bulkWrite(operations, { ordered: false });
}

async function findFoodsForPlan(FoodModel = Food) {
  const records = await FoodModel.find({ isActive: { $ne: false } })
    .limit(5000)
    .lean();
  return records.map(normalizeFood);
}

module.exports = {
  indianFoods,
  normalizeFood,
  hasCompleteNutrition,
  getSeedMealTypes,
  toSeedFood,
  searchIndianFoods,
  getIndianFoodById,
  seedIndianFoods,
  findFoodsForPlan,
  MEAL_TYPES,
  BUILDER_MEAL_TYPES,
};
