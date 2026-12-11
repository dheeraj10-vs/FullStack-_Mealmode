const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const {
  calculateBMR,
  calculateNutritionProfile,
} = require("../utils/nutritionCalculator");
const {
  generateWeeklyMealPlan,
  generateSmartMealSuggestions,
  isFoodAllowed,
  MEAL_TYPES,
  DAYS,
} = require("../utils/smartMealEngine");
const {
  searchIndianFoods,
  indianFoods,
  toSeedFood,
  normalizeFood,
} = require("../utils/indianFoodService");
const {
  getPreferenceConflict,
  validateFoodPreference,
} = require("../utils/preferenceValidation");
const User = require("../models/User");
const Recipe = require("../models/Recipe");
const Meal = require("../models/Meal");
const Food = require("../models/Food");
const { getMondayDate } = require("../controllers/mealPlanController");
const recipeController = require("../controllers/recipeController");
const mealController = require("../controllers/mealController");
const { prepareFoodItems } = require("../utils/mealFoodUtils");

function createFoods() {
  const foods = [];
  MEAL_TYPES.forEach((mealType, slotIndex) => {
    for (let index = 0; index < 12; index += 1) {
      const vegetarian = index < 9;
      const base = {
        _id: `${slotIndex}-${index}`,
        name: `${mealType} Regional Dish ${index}`,
        description: `${mealType} Regional Dish ${index}`,
        category: index % 2 ? "South Indian" : "North Indian",
        foodType: vegetarian ? "Vegetarian" : "Non-Vegetarian",
        mealTypes: [mealType],
        ingredients: vegetarian
          ? [`lentil-${slotIndex}-${index}`, `rice-${slotIndex}-${index}`]
          : [`chicken-${slotIndex}-${index}`, `spice-${slotIndex}-${index}`],
        proteinSource: vegetarian ? `legume-${index % 3}` : "chicken",
        nutrientsPer100g: {
          calories: 130 + (index % 5) * 15,
          protein: vegetarian ? 12 + (index % 4) * 2 : 22,
          carbs: 18 + (index % 4) * 3,
          fats: 4 + (index % 3) * 2,
        },
      };
      foods.push(base);
    }
  });
  foods.push({
    _id: "hidden-egg",
    name: "Vegetarian eggplant dish",
    category: "North Indian",
    foodType: "Vegetarian",
    mealTypes: ["Dinner"],
    ingredients: ["egg", "aubergine"],
    nutrientsPer100g: { calories: 100, protein: 5, carbs: 10, fats: 3 },
  });
  return foods;
}

function createFoodProfile(overrides = {}) {
  return {
    dailyCalorieTarget: 2200,
    dailyProteinTarget: 140,
    dailyCarbsTarget: 240,
    dailyFatsTarget: 70,
    fitnessGoal: "Maintain",
    activityLevel: "moderate",
    workoutTiming: "evening",
    foodPreference: "Vegetarian",
    allergies: [],
    dislikedFoods: [],
    ...overrides,
  };
}

function injectedFoodSearch(foods) {
  return async () => foods;
}

test("calculateBMR rejects missing or invalid age, weight, height", () => {
  assert.throws(() => calculateBMR({ age: undefined, weight: 70, height: 175 }));
  assert.throws(() => calculateBMR({ age: 24, weight: 0, height: 175 }));
  assert.throws(() => calculateBMR({ age: 24, weight: 70, height: "" }));
});

test("Mifflin-St Jeor calculates male and female BMR accurately", () => {
  const male = calculateBMR({ age: 25, gender: "male", weight: 75, height: 180 });
  assert.equal(male.bmr, 1755);

  const female = calculateBMR({ age: 28, gender: "female", weight: 60, height: 165 });
  assert.equal(female.bmr, 1330);
});

test("nutrition targets change with user profile and goals", () => {
  const profile = calculateNutritionProfile({
    age: 30,
    gender: "male",
    weight: 80,
    height: 178,
    activityLevel: "moderate",
    fitnessGoal: "Lose Weight",
    foodPreference: "Both",
  });
  assert.equal(profile.bmr, 1768);
  assert.equal(profile.tdee, Math.round(1768 * 1.55));
  assert.equal(profile.dailyCalorieTarget, profile.tdee - 500);
  assert.ok(profile.dailyProteinTarget > 0);
});

test("User schema requires body metrics and persists workout timing", () => {
  const userWithoutBiometrics = new User({
    name: "Test User",
    email: "test@example.com",
    password: "password123",
    bmr: 1600,
    tdee: 2200,
    dailyCalorieTarget: 2200,
    dailyProteinTarget: 150,
    dailyCarbsTarget: 220,
    dailyFatsTarget: 70,
  });

  const validationError = userWithoutBiometrics.validateSync();
  assert.ok(validationError.errors.age);
  assert.ok(validationError.errors.weight);
  assert.ok(validationError.errors.height);
  assert.equal(userWithoutBiometrics.workoutTiming, "evening");
  assert.deepEqual(userWithoutBiometrics.dislikedFoods, []);
});

test("week start calculation returns the local Monday date", () => {
  assert.equal(getMondayDate(new Date(2026, 11, 10, 10)), "2026-12-07");
});

test("food search reads Mongo-style Food records and filters by preference", async () => {
  const records = createFoods();
  const mockModel = {
    find: () => ({
      limit: () => ({
        lean: async () => records,
      }),
    }),
  };
  const result = await searchIndianFoods(
    { query: "regional dish", pageSize: 100, foodPreference: "Vegetarian" },
    mockModel
  );
  assert.ok(result.foods.length > 0);
  assert.ok(result.foods.every((food) => food.foodType === "Vegetarian"));
  assert.ok(result.foods.every((food) => food.dataType === "Indian Food Catalog"));
});

test("food search supports region and nutrition filters from database values", async () => {
  const records = createFoods();
  const mockModel = {
    find: () => ({
      limit: () => ({
        lean: async () => records,
      }),
    }),
  };
  const result = await searchIndianFoods(
    {
      query: "",
      pageSize: 100,
      foodPreference: "Vegetarian",
      foodType: "Vegetarian",
      region: "South Indian",
      nutritionFilter: "high-carbohydrate",
    },
    mockModel
  );
  assert.ok(result.foods.length > 0);
  assert.ok(result.foods.every((food) => food.foodCategory === "South Indian"));
  assert.ok(result.foods.every((food) => food.nutrientsPer100g.carbs >= 25));
});

test("dietary checks catch animal ingredients even with a vegetarian label", () => {
  const hiddenEgg = createFoods().find((food) => food._id === "hidden-egg");
  assert.equal(isFoodAllowed(hiddenEgg, "Vegetarian", []), false);
  assert.equal(
    getPreferenceConflict({
      preference: "Vegetarian",
      foodType: "Vegetarian",
      text: "Eggplant curry",
    }),
    null
  );
  assert.ok(
    getPreferenceConflict({
      preference: "Vegetarian",
      foodType: "Vegetarian",
      text: "Paneer curry with egg",
    })
  );
  assert.throws(() => validateFoodPreference("Vegan"));
  assert.equal(
    isFoodAllowed(createFoods().find((food) => food.foodType === "Non-Vegetarian"), "Non-Vegetarian"),
    true
  );
  assert.equal(
    isFoodAllowed(createFoods().find((food) => food.foodType === "Vegetarian"), "Non-Vegetarian"),
    true
  );
  const peanutDish = {
    ...createFoods().find((food) => food.foodType === "Vegetarian"),
    ingredients: ["roasted peanuts"],
  };
  assert.equal(isFoodAllowed(peanutDish, "Vegetarian", ["peanut"]), false);
});

test("weekly plan contains six meals each day and avoids consecutive main dish repeats", async () => {
  const foods = createFoods();
  const plan = await generateWeeklyMealPlan({
    profile: createFoodProfile(),
    userId: "user-1",
    variationSeed: 11,
    foodSearch: injectedFoodSearch(foods),
  });

  assert.deepEqual(plan.days.map((entry) => entry.day), DAYS);
  assert.ok(plan.days.every((entry) => entry.meals.length === 6));
  assert.ok(plan.days.every((entry) => MEAL_TYPES.every((type) =>
    entry.meals.some((meal) => meal.mealType === type)
  )));
  assert.ok(
    plan.days.every((entry) =>
      entry.meals.every((meal) =>
        meal.items.every((item) => item.foodType === "Vegetarian")
      )
    )
  );
  for (let index = 1; index < plan.days.length; index += 1) {
    const previousIds = new Set(
      plan.days[index - 1].meals.map((meal) => meal.mainFoodId)
    );
    for (const meal of plan.days[index].meals) {
      assert.ok(!previousIds.has(meal.mainFoodId));
    }
  }
  assert.equal(plan.totalNutrition.calories, plan.days.reduce(
    (sum, entry) => sum + entry.totals.calories, 0
  ));
  assert.ok(
    plan.days.every(
      (entry) =>
        Math.abs(entry.totals.calories - entry.targets.calories) /
          entry.targets.calories <
        0.1
    )
  );
});

test("regional Indian catalog makes a seven-day plan close to profile nutrition targets", async () => {
  const foods = indianFoods.map((food) =>
    normalizeFood(toSeedFood(food))
  );
  const plan = await generateWeeklyMealPlan({
    profile: createFoodProfile(),
    userId: "catalog-vegetarian",
    variationSeed: 11,
    foodSearch: injectedFoodSearch(foods),
  });
  assert.equal(plan.days.length, 7);
  for (const day of plan.days) {
    assert.ok(
      Math.abs(day.totals.calories - day.targets.calories) /
        day.targets.calories <
        0.1
    );
    assert.ok(
      Math.abs(day.totals.protein - day.targets.protein) /
        day.targets.protein <
        0.3
    );
    assert.ok(
      day.meals.every((meal) =>
        meal.items.every((item) => item.foodType === "Vegetarian")
      )
    );
  }
});

test("different profiles and seeds produce different food selections", async () => {
  const foods = createFoods();
  const first = await generateWeeklyMealPlan({
    profile: createFoodProfile(),
    userId: "user-a",
    variationSeed: 17,
    foodSearch: injectedFoodSearch(foods),
  });
  const second = await generateWeeklyMealPlan({
    profile: createFoodProfile({
      dailyCalorieTarget: 1900,
      fitnessGoal: "Lose Weight",
      activityLevel: "active",
      workoutTiming: "morning",
    }),
    userId: "user-b",
    variationSeed: 31,
    foodSearch: injectedFoodSearch(foods),
  });
  const signature = (plan) =>
    plan.days
      .flatMap((day) => day.meals)
      .map((meal) => meal.items.map((item) => item.foodId).join("+"))
      .join("|");
  assert.notEqual(signature(first), signature(second));
});

test("regenerating one meal returns the other five saved meals unchanged", async () => {
  const foods = createFoods();
  const existingMeals = MEAL_TYPES.slice(1).map((mealType, index) => ({
    day: "Wednesday",
    mealType,
    title: `Saved ${mealType}`,
    calories: 300 + index,
    protein: 20,
    carbs: 30,
    fats: 10,
    items: [],
  }));
  const plan = await generateWeeklyMealPlan({
    profile: createFoodProfile(),
    userId: "user-regen",
    variationSeed: 99,
    foodSearch: injectedFoodSearch(foods),
    scope: "meal",
    day: "Wednesday",
    mealType: "Breakfast",
    existingMeals,
  });
  const day = plan.days[0];
  assert.equal(day.meals.length, 6);
  assert.equal(day.meals.find((meal) => meal.mealType === "Morning Snack").title, "Saved Morning Snack");
  assert.notEqual(day.meals.find((meal) => meal.mealType === "Breakfast").title, undefined);
});

test("regenerating a day returns only that day and all six meal slots", async () => {
  const plan = await generateWeeklyMealPlan({
    profile: createFoodProfile(),
    userId: "day-regen",
    variationSeed: 101,
    foodSearch: injectedFoodSearch(createFoods()),
    scope: "day",
    day: "Thursday",
  });
  assert.deepEqual(plan.days.map((entry) => entry.day), ["Thursday"]);
  assert.equal(plan.days[0].meals.length, 6);
});

test("planner asks for more food records instead of repeating when a slot is empty", async () => {
  await assert.rejects(
    generateWeeklyMealPlan({
      profile: createFoodProfile(),
      userId: "empty-slot",
      foodSearch: injectedFoodSearch([]),
    }),
    /No suitable Indian foods were found in MongoDB/
  );
});

test("planner refuses to repeat dishes when records cannot support a varied week", async () => {
  const oneFoodPerSlot = createFoods().filter((food) =>
    food._id.endsWith("-0")
  );
  await assert.rejects(
    generateWeeklyMealPlan({
      profile: createFoodProfile(),
      userId: "too-few-foods",
      foodSearch: injectedFoodSearch(oneFoodPerSlot),
    }),
    /Not enough suitable Indian foods/
  );
});

test("smart suggestions return varied category options using remaining targets", async () => {
  const recommendations = await generateSmartMealSuggestions({
    profile: createFoodProfile(),
    remainingNutrition: {
      calories: 1650,
      protein: 110,
      carbs: 180,
      fats: 50,
    },
    userId: "suggestions-veg",
    variationSeed: 171,
    foodSearch: injectedFoodSearch(createFoods()),
  });

  assert.equal(recommendations.length, 7);
  assert.ok(recommendations.every((category) => category.options.length === 3));
  assert.ok(
    recommendations.every((category) =>
      category.options.every((option) =>
        option.items.every((item) => item.foodType === "Vegetarian")
      )
    )
  );
  for (const category of recommendations) {
    assert.equal(
      new Set(category.options.map((option) => option.id)).size,
      category.options.length
    );
    assert.ok(category.options.every((option) => option.reason.length > 10));
  }
});

test("smart suggestions can regenerate one category and exclude disliked foods", async () => {
  const recommendations = await generateSmartMealSuggestions({
    profile: createFoodProfile({
      foodPreference: "Both",
      dislikedFoods: ["chicken"],
    }),
    category: "Lunch",
    excludedFoodIds: ["1-0"],
    userId: "suggestions-scoped",
    variationSeed: 71,
    foodSearch: injectedFoodSearch(createFoods()),
  });

  assert.equal(recommendations.length, 1);
  assert.equal(recommendations[0].key, "Lunch");
  assert.ok(
    recommendations[0].options.every((option) =>
      option.items.every(
        (item) =>
          item.foodType === "Vegetarian" &&
          !item.ingredients.some((ingredient) =>
            ingredient.toLowerCase().includes("chicken")
          ) &&
          item.foodId !== "1-0"
      )
    )
  );
});

test("builder nutrition is recalculated from Mongo food records and quantities", async () => {
  const records = [
    {
      _id: new mongoose.Types.ObjectId(),
      name: "Paneer curry",
      category: "North Indian",
      foodType: "Vegetarian",
      mealTypes: ["Lunch"],
      ingredients: ["paneer", "tomato"],
      nutrientsPer100g: { calories: 180, protein: 14, carbs: 8, fats: 11 },
    },
    {
      _id: new mongoose.Types.ObjectId(),
      name: "Curd",
      category: "North Indian",
      foodType: "Vegetarian",
      mealTypes: ["Lunch"],
      ingredients: ["curd"],
      nutrientsPer100g: { calories: 60, protein: 3, carbs: 4, fats: 3 },
    },
  ];
  const foodModel = {
    find: () => ({ lean: async () => records }),
  };
  const prepared = await prepareFoodItems({
    items: [
      { foodId: records[0]._id, grams: 150, calories: 9999 },
      { foodId: records[1]._id, grams: 100 },
    ],
    mealType: "Lunch",
    user: createFoodProfile(),
    FoodModel: foodModel,
  });

  assert.deepEqual(prepared.totals, {
    calories: 330,
    protein: 24,
    carbs: 16,
    fats: 19.5,
  });
  assert.equal(prepared.items[0].calories, 270);
});

test("builder rejects animal ingredients hidden behind a vegetarian label", async () => {
  const record = {
    _id: new mongoose.Types.ObjectId(),
    name: "Veg cutlet",
    category: "Indian Snack",
    foodType: "Vegetarian",
    mealTypes: ["Breakfast"],
    ingredients: ["potato", "egg"],
    nutrientsPer100g: { calories: 150, protein: 5, carbs: 20, fats: 4 },
  };
  const foodModel = {
    find: () => ({ lean: async () => [record] }),
  };
  await assert.rejects(
    prepareFoodItems({
      items: [{ foodId: record._id, grams: 100 }],
      mealType: "Breakfast",
      user: createFoodProfile(),
      FoodModel: foodModel,
    }),
    /conflicts with your dietary preference/
  );
});

test("custom meal schema stores user ownership, category, food portions and favorites", () => {
  const recipe = new Recipe({
    user: new mongoose.Types.ObjectId(),
    title: "Paneer Lunch",
    recipeKind: "custom-meal",
    category: "Lunch",
    foodType: "Vegetarian",
    calories: 300,
    protein: 25,
    carbs: 20,
    fats: 10,
    isFavorite: true,
    items: [
      {
        food: new mongoose.Types.ObjectId(),
        name: "Paneer",
        foodType: "Vegetarian",
        ingredients: ["paneer"],
        grams: 150,
        calories: 300,
        protein: 25,
        carbs: 20,
        fats: 10,
      },
    ],
  });
  assert.equal(recipe.validateSync(), undefined);
  assert.equal(recipe.recipeKind, "custom-meal");
  assert.equal(recipe.items[0].grams, 150);
});

test("custom meal save/reload handlers use validated nutrition and only explicit eaten action creates a meal", async () => {
  const userId = new mongoose.Types.ObjectId();
  const records = [
    {
      _id: new mongoose.Types.ObjectId(),
      name: "Paneer curry",
      category: "North Indian",
      foodType: "Vegetarian",
      mealTypes: ["Lunch"],
      ingredients: ["paneer", "tomato"],
      proteinSource: "dairy",
      nutrientsPer100g: { calories: 180, protein: 14, carbs: 8, fats: 11 },
    },
    {
      _id: new mongoose.Types.ObjectId(),
      name: "Curd",
      category: "Dairy",
      foodType: "Vegetarian",
      mealTypes: ["Lunch"],
      ingredients: ["curd"],
      proteinSource: "dairy",
      nutrientsPer100g: { calories: 60, protein: 3, carbs: 4, fats: 3 },
    },
  ];
  const originals = {
    foodFind: Food.find,
    recipeCreate: Recipe.create,
    recipeFind: Recipe.find,
    mealCreate: Meal.create,
  };
  let savedRecipe;
  let eatenMeal;
  const recipeResponse = { statusCode: 200, body: null };
  const reloadResponse = { statusCode: 200, body: null };
  const mealResponse = { statusCode: 200, body: null };
  const makeResponse = (target) => ({
    status(code) {
      target.statusCode = code;
      return this;
    },
    json(body) {
      target.body = body;
      return this;
    },
  });
  const next = (error) => {
    if (error) throw error;
  };

  try {
    Food.find = () => ({ lean: async () => records });
    Recipe.create = async (document) => {
      savedRecipe = { ...document, _id: new mongoose.Types.ObjectId() };
      return savedRecipe;
    };
    Recipe.find = (filter) => ({
      sort: async () => {
        assert.equal(String(filter.user), String(userId));
        assert.equal(filter.recipeKind, "custom-meal");
        return [savedRecipe];
      },
    });
    Meal.create = async (document) => {
      eatenMeal = { ...document, _id: new mongoose.Types.ObjectId() };
      return eatenMeal;
    };
    const user = {
      _id: userId,
      foodPreference: "Vegetarian",
      allergies: [],
      dislikedFoods: [],
    };
    const items = [
      { foodId: records[0]._id, grams: 150, calories: 99999 },
      { foodId: records[1]._id, grams: 100 },
    ];

    await recipeController.createCustomMeal(
      { user, body: { title: "Paneer lunch", category: "Lunch", items } },
      makeResponse(recipeResponse),
      next
    );
    assert.equal(recipeResponse.statusCode, 201);
    assert.equal(savedRecipe.user, userId);
    assert.equal(savedRecipe.recipeKind, "custom-meal");
    assert.equal(savedRecipe.calories, 330);
    assert.equal(eatenMeal, undefined);

    await recipeController.getRecipes(
      { user, query: { kind: "custom-meal" } },
      makeResponse(reloadResponse),
      next
    );
    assert.equal(reloadResponse.body[0]._id, savedRecipe._id);

    await mealController.createMealFromFoods(
      {
        user,
        body: {
          title: "Paneer lunch",
          category: "Lunch",
          date: "2026-12-10",
          source: "suggestion",
          items,
        },
      },
      makeResponse(mealResponse),
      next
    );
    assert.equal(mealResponse.statusCode, 201);
    assert.equal(eatenMeal.user, userId);
    assert.equal(eatenMeal.source, "suggestion");
    assert.equal(eatenMeal.calories, 330);
  } finally {
    Food.find = originals.foodFind;
    Recipe.create = originals.recipeCreate;
    Recipe.find = originals.recipeFind;
    Meal.create = originals.mealCreate;
  }
});
