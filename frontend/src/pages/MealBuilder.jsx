import { useEffect, useMemo, useState } from "react";
import {
  CalendarPlus,
  Check,
  ChefHat,
  Heart,
  ImageOff,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Utensils,
} from "lucide-react";
import api from "../services/api";
import useAuth from "../hooks/useAuth";
import { getMondayDate, getTodayDate } from "../utils/dateUtils";

const MEAL_CATEGORIES = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Pre-workout",
  "Post-workout",
  "Evening Snack",
  "Dinner",
];
const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const NUTRIENTS = ["calories", "protein", "carbs", "fats"];
const ZERO_NUTRITION = { calories: 0, protein: 0, carbs: 0, fats: 0 };
const nutritionLabel = { calories: "Calories", protein: "Protein", carbs: "Carbs", fats: "Fat" };

function foodId(food) {
  return String(food.fdcId || food._id || food.id);
}

function foodNutrition(food, grams) {
  const ratio = Math.max(0, Number(grams) || 0) / 100;
  const nutrients = food.nutrientsPer100g || {};
  return {
    calories: (Number(nutrients.calories) || 0) * ratio,
    protein: (Number(nutrients.protein) || 0) * ratio,
    carbs: (Number(nutrients.carbs) || 0) * ratio,
    fats: (Number(nutrients.fats) || 0) * ratio,
  };
}

function sumMeals(meals) {
  return meals.reduce(
    (total, meal) => ({
      calories: total.calories + Number(meal.calories || 0),
      protein: total.protein + Number(meal.protein || 0),
      carbs: total.carbs + Number(meal.carbs || 0),
      fats: total.fats + Number(meal.fats || 0),
    }),
    { ...ZERO_NUTRITION }
  );
}

function sumBasket(items) {
  return items.reduce((total, entry) => {
    const nutrition = foodNutrition(entry.food, entry.grams);
    return NUTRIENTS.reduce(
      (next, nutrient) => ({ ...next, [nutrient]: next[nutrient] + nutrition[nutrient] }),
      total
    );
  }, { ...ZERO_NUTRITION });
}

function MacroValues({ totals }) {
  return (
    <div className="meal-macro-grid">
      {NUTRIENTS.map((nutrient) => (
        <div className="meal-macro-tile" key={nutrient}>
          <span>{nutritionLabel[nutrient]}</span>
          <strong>
            {nutrient === "calories"
              ? `${Math.round(totals[nutrient] || 0)} kcal`
              : `${Number(totals[nutrient] || 0).toFixed(1)} g`}
          </strong>
        </div>
      ))}
    </div>
  );
}

function FoodCard({ food, onAdd }) {
  const nutrients = food.nutrientsPer100g || ZERO_NUTRITION;
  return (
    <article className="builder-food-card">
      {food.imageUrl ? (
        <img
          className="builder-food-image"
          src={food.imageUrl}
          alt={food.description}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      ) : (
        <div className="builder-food-image builder-food-placeholder" aria-hidden="true">
          <ImageOff size={21} />
        </div>
      )}
      <div className="builder-food-content">
        <div className="builder-food-heading">
          <div>
            <h3>{food.description}</h3>
            <span className="muted-sm">
              {food.region || food.foodCategory} · {food.foodType}
            </span>
          </div>
          <span className={`tag ${food.foodType === "Vegetarian" ? "tag-veg" : "tag-nonveg"}`}>
            {food.foodType === "Vegetarian" ? "Veg" : "Non-veg"}
          </span>
        </div>
        <div className="macro-row">
          <span>{Math.round(nutrients.calories || 0)} kcal</span>
          <span>P {Number(nutrients.protein || 0).toFixed(1)}g</span>
          <span>C {Number(nutrients.carbs || 0).toFixed(1)}g</span>
          <span>per 100g</span>
        </div>
        <button type="button" className="btn-secondary builder-add-food" onClick={() => onAdd(food)}>
          <Plus size={15} /> Add food
        </button>
      </div>
    </article>
  );
}

function MealBuilder() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("builder");
  const [category, setCategory] = useState("Breakfast");
  const [query, setQuery] = useState("");
  const [foodTypeFilter, setFoodTypeFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const [nutritionFilter, setNutritionFilter] = useState("");
  const [foods, setFoods] = useState([]);
  const [foodPage, setFoodPage] = useState(1);
  const [foodTotalHits, setFoodTotalHits] = useState(0);
  const [foodsLoading, setFoodsLoading] = useState(true);
  const [foodsError, setFoodsError] = useState("");
  const [basket, setBasket] = useState([]);
  const [mealTitle, setMealTitle] = useState("");
  const [savedMeals, setSavedMeals] = useState([]);
  const [todayMeals, setTodayMeals] = useState([]);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [weekStart, setWeekStart] = useState(() => getMondayDate());
  const [savingAction, setSavingAction] = useState("");
  const [savedLoadingId, setSavedLoadingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [suggestions, setSuggestions] = useState([]);
  const [suggestionMeta, setSuggestionMeta] = useState(null);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState("");
  const [workingOption, setWorkingOption] = useState("");

  const basketTotals = useMemo(() => sumBasket(basket), [basket]);
  const eatenTotals = useMemo(() => sumMeals(todayMeals), [todayMeals]);
  const dailyTargets = {
    calories: Number(user?.dailyCalorieTarget || 0),
    protein: Number(user?.dailyProteinTarget || 0),
    carbs: Number(user?.dailyCarbsTarget || 0),
    fats: Number(user?.dailyFatsTarget || 0),
  };
  const remainingAfterMeal = NUTRIENTS.reduce(
    (remaining, nutrient) => ({
      ...remaining,
      [nutrient]: Math.max(
        0,
        dailyTargets[nutrient] - eatenTotals[nutrient] - basketTotals[nutrient]
      ),
    }),
    {}
  );

  useEffect(() => {
    setFoodPage(1);
  }, [category, query, foodTypeFilter, regionFilter, nutritionFilter]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (foodPage === 1) {
        setFoods([]);
        setFoodTotalHits(0);
      }
      setFoodsLoading(true);
      setFoodsError("");
      try {
        const params = {
          q: query.trim(),
          mealType: category,
          pageSize: 48,
          pageNumber: foodPage,
        };
        if (foodTypeFilter) params.foodType = foodTypeFilter;
        if (regionFilter) params.region = regionFilter;
        if (nutritionFilter) params.nutritionFilter = nutritionFilter;
        const { data } = await api.get("/foods/search", { params });
        if (active) {
          setFoods((current) =>
            foodPage === 1
              ? data.foods || []
              : [...current, ...(data.foods || [])]
          );
          setFoodTotalHits(Number(data.totalHits) || 0);
        }
      } catch (requestError) {
        if (active) {
          setFoods([]);
          setFoodsError(
            requestError.response?.data?.message || "Could not load foods from the Indian food collection."
          );
        }
      } finally {
        if (active) setFoodsLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, query, foodTypeFilter, regionFilter, nutritionFilter, foodPage]);

  const refreshSavedMeals = async () => {
    const { data } = await api.get("/recipes?kind=custom-meal");
    setSavedMeals(data);
  };

  const refreshTodayMeals = async () => {
    const { data } = await api.get(`/meals?date=${getTodayDate()}`);
    setTodayMeals(data);
  };

  useEffect(() => {
    refreshSavedMeals().catch((requestError) => {
      setError(requestError.response?.data?.message || "Could not load your saved custom meals.");
    });
    refreshTodayMeals().catch((requestError) => {
      setError(requestError.response?.data?.message || "Could not load today's consumed meals.");
    });
  }, []);

  const clearAlerts = () => {
    setMessage("");
    setError("");
  };

  const addFood = (food) => {
    clearAlerts();
    const grams = Number(food.portions?.[0]?.gramWeight) || 100;
    setBasket((current) => [
      ...current,
      { key: `${foodId(food)}-${Date.now()}-${Math.random()}`, food, grams },
    ]);
  };

  const updateQuantity = (key, grams) => {
    setBasket((current) =>
      current.map((entry) => (entry.key === key ? { ...entry, grams } : entry))
    );
  };

  const removeFood = (key) => {
    setBasket((current) => current.filter((entry) => entry.key !== key));
  };

  const foodPayload = () =>
    basket.map((entry) => ({ foodId: foodId(entry.food), grams: Number(entry.grams) }));

  const saveCustomMeal = async () => {
    if (!basket.length) {
      setError("Add at least one food to build your meal.");
      return;
    }
    clearAlerts();
    setSavingAction("custom");
    try {
      await api.post("/recipes/custom-meal", {
        title: mealTitle.trim(),
        category,
        items: foodPayload(),
      });
      setMessage("Custom meal saved. It is separate from your meal plans and consumed history.");
      await refreshSavedMeals();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save this custom meal.");
    } finally {
      setSavingAction("");
    }
  };

  const addMealToToday = async () => {
    if (!basket.length) {
      setError("Add at least one food before recording a meal.");
      return;
    }
    clearAlerts();
    setSavingAction("today");
    try {
      await api.post("/meals/from-foods", {
        title: mealTitle.trim(),
        category,
        date: getTodayDate(),
        items: foodPayload(),
        source: "food-builder",
      });
      setBasket([]);
      setMealTitle("");
      setMessage("Meal recorded as eaten. Your consumed nutrition has been updated.");
      await refreshTodayMeals();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not record this meal.");
    } finally {
      setSavingAction("");
    }
  };

  const addMealToPlan = async () => {
    if (!basket.length) {
      setError("Add at least one food before planning a meal.");
      return;
    }
    clearAlerts();
    setSavingAction("plan");
    try {
      await api.post("/meal-plans", {
        day: selectedDay,
        weekStart,
        mealType: category,
        title: mealTitle.trim(),
        items: foodPayload(),
      });
      setMessage(`${category} was added to ${selectedDay}, ${weekStart}. This is planned only, not consumed.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not add this meal to the weekly planner.");
    } finally {
      setSavingAction("");
    }
  };

  const loadSavedMeal = async (meal) => {
    setSavedLoadingId(meal._id);
    clearAlerts();
    try {
      const entries = await Promise.all(
        meal.items.map(async (item, index) => {
          const id =
            typeof item.food === "object" ? item.food._id : item.food;
          const { data } = await api.get(`/foods/${encodeURIComponent(id)}`);
          return {
            key: `saved-${meal._id}-${index}`,
            food: data.food,
            grams: item.grams,
          };
        })
      );
      setCategory(meal.category);
      setMealTitle(meal.title);
      setBasket(entries);
      setActiveTab("builder");
      setMessage(`Loaded ${meal.title} using current MongoDB food nutrition values.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load that saved meal.");
    } finally {
      setSavedLoadingId("");
    }
  };

  const toggleFavorite = async (meal) => {
    clearAlerts();
    try {
      await api.patch(`/recipes/${meal._id}/favorite`);
      await refreshSavedMeals();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update favorite.");
    }
  };

  const generateSuggestions = async (categoryKey) => {
    setSuggestionsError("");
    setSuggestionsLoading(true);
    try {
      const { data } = await api.post("/meal-plans/suggestions", {
        category: categoryKey,
        count: 3,
        variationSeed: Date.now(),
        date: getTodayDate(),
      });
      setSuggestions(data.recommendations || []);
      setSuggestionMeta(data);
    } catch (requestError) {
      setSuggestionsError(
        requestError.response?.data?.message || "Could not generate suggestions from your food collection."
      );
    } finally {
      setSuggestionsLoading(false);
    }
  };

  const showAnotherOption = async (categoryKey, optionIndex, currentOption) => {
    const operationId = `${categoryKey}-${optionIndex}`;
    setWorkingOption(operationId);
    setSuggestionsError("");
    try {
      const { data } = await api.post("/meal-plans/suggestions", {
        category: categoryKey,
        count: 1,
        variationSeed: Date.now() + Math.floor(Math.random() * 100000),
        excludedFoodIds: currentOption.items.map((item) => item.foodId),
        date: getTodayDate(),
      });
      const nextOption = data.recommendations?.[0]?.options?.[0];
      if (!nextOption) {
        throw new Error("No other suitable option is available. Add more Indian food records.");
      }
      setSuggestions((current) =>
        current.map((group) =>
          group.key !== categoryKey
            ? group
            : {
                ...group,
                options: group.options.map((option, index) =>
                  index === optionIndex ? nextOption : option
                ),
              }
        )
      );
      setSuggestionMeta((current) => current ? { ...current, ...data } : data);
    } catch (requestError) {
      setSuggestionsError(
        requestError.response?.data?.message || requestError.message || "Could not find another option."
      );
    } finally {
      setWorkingOption("");
    }
  };

  const favoriteSuggestion = async (option) => {
    const operationId = `favorite-${option.id}`;
    setWorkingOption(operationId);
    setSuggestionsError("");
    try {
      await api.post("/recipes/custom-meal", {
        title: option.title,
        category: option.mealType,
        items: option.items.map((item) => ({
          foodId: item.foodId,
          grams: item.grams,
        })),
        isFavorite: true,
      });
      await refreshSavedMeals();
      setMessage("Suggestion saved to your custom meals and favorites.");
    } catch (requestError) {
      setSuggestionsError(
        requestError.response?.data?.message || "Could not save this suggestion to favorites."
      );
    } finally {
      setWorkingOption("");
    }
  };

  const markSuggestionEaten = async (option) => {
    const operationId = `eaten-${option.id}`;
    setWorkingOption(operationId);
    setSuggestionsError("");
    try {
      await api.post("/meals/from-foods", {
        title: option.title,
        category: option.mealType,
        date: getTodayDate(),
        source: "suggestion",
        items: option.items.map((item) => ({
          foodId: item.foodId,
          grams: item.grams,
        })),
      });
      await refreshTodayMeals();
      setMessage("Suggestion marked as eaten after your confirmation.");
    } catch (requestError) {
      setSuggestionsError(
        requestError.response?.data?.message || "Could not record this meal."
      );
    } finally {
      setWorkingOption("");
    }
  };

  const addSuggestionToPlan = async (option) => {
    const operationId = `plan-${option.id}`;
    setWorkingOption(operationId);
    setSuggestionsError("");
    try {
      await api.post("/meal-plans", {
        day: selectedDay,
        weekStart,
        mealType: option.mealType,
        title: option.title,
        items: option.items.map((item) => ({
          foodId: item.foodId,
          grams: item.grams,
        })),
      });
      setMessage(`${option.mealType} was added to ${selectedDay}'s plan only.`);
    } catch (requestError) {
      setSuggestionsError(
        requestError.response?.data?.message || "Could not add this suggestion to the weekly plan."
      );
    } finally {
      setWorkingOption("");
    }
  };

  const replacePlannedMeal = async (option) => {
    const operationId = `replace-${option.id}`;
    setWorkingOption(operationId);
    setSuggestionsError("");
    const requestBody = {
      scope: "meal",
      weekStart,
      day: selectedDay,
      mealType: option.mealType,
      replaceExisting: false,
      days: [
        {
          day: selectedDay,
          meals: [
            {
              mealType: option.mealType,
              title: option.title,
              items: option.items.map((item) => ({
                foodId: item.foodId,
                grams: item.grams,
              })),
            },
          ],
        },
      ],
    };
    try {
      await api.post("/meal-plans/apply-recommendations", requestBody);
      setMessage(`Only ${selectedDay} ${option.mealType} was added to the weekly plan.`);
    } catch (requestError) {
      if (
        requestError.response?.status === 409 &&
        window.confirm(
          `Replace only ${selectedDay} ${option.mealType} in the week starting ${weekStart}? Other planned meals and consumed records will stay unchanged.`
        )
      ) {
        try {
          await api.post("/meal-plans/apply-recommendations", {
            ...requestBody,
            replaceExisting: true,
          });
          setMessage(`Only ${selectedDay} ${option.mealType} was replaced. Other meals were preserved.`);
        } catch (replaceError) {
          setSuggestionsError(
            replaceError.response?.data?.message || "Could not replace the planned meal."
          );
        }
      } else {
        setSuggestionsError(
          requestError.response?.data?.message || "Could not replace the planned meal."
        );
      }
    } finally {
      setWorkingOption("");
    }
  };

  const clearBuilder = () => {
    setBasket([]);
    setMealTitle("");
    clearAlerts();
  };

  return (
    <div className="page-container">
      <div className="page-header meal-studio-header">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> INDIAN FOOD STUDIO</span>
          <h1>Build meals. Make progress.</h1>
          <p className="muted">
            Personalized for {user?.fitnessGoal || "your goals"} · {user?.foodPreference || "Both"} preference ·{" "}
            {Number(user?.dailyCalorieTarget || 0).toLocaleString()} kcal/day
          </p>
        </div>
        <div className="meal-studio-tabs" role="tablist" aria-label="Meal studio tools">
          <button
            type="button"
            className={activeTab === "builder" ? "active" : ""}
            onClick={() => setActiveTab("builder")}
          >
            <ChefHat size={16} /> Build a Meal
          </button>
          <button
            type="button"
            className={activeTab === "suggestions" ? "active" : ""}
            onClick={() => setActiveTab("suggestions")}
          >
            <Sparkles size={16} /> Smart Suggestions
          </button>
        </div>
      </div>

      {message && <div className="alert-info">{message}</div>}
      {error && <div className="alert-error">{error}</div>}

      {activeTab === "builder" ? (
        <div className="meal-builder-layout">
          <div className="meal-builder-main">
            <section className="card">
              <div className="card-header-row">
                <div>
                  <h2>1. Choose a meal category</h2>
                  <p className="muted-sm">Your category also filters food records by their MongoDB tags.</p>
                </div>
                <span className="badge">
                  <Utensils size={14} /> {foods.length}{foodTotalHits ? ` / ${foodTotalHits}` : ""} foods
                </span>
              </div>
              <div className="meal-category-list">
                {MEAL_CATEGORIES.map((mealCategory) => (
                  <button
                    key={mealCategory}
                    type="button"
                    className={category === mealCategory ? "selected" : ""}
                    onClick={() => setCategory(mealCategory)}
                  >
                    {mealCategory}
                  </button>
                ))}
              </div>
            </section>

            <section className="card">
              <div className="card-header-row">
                <div>
                  <h2>2. Explore Indian foods</h2>
                  <p className="muted-sm">Nutrition comes from your MongoDB Food records (per 100g).</p>
                </div>
              </div>
              <div className="builder-filter-grid">
                <div className="search-input-wrap builder-search">
                  <Search size={16} className="search-icon" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search paneer, idli, dal, poha..."
                    aria-label="Search Indian foods"
                  />
                </div>
                <select
                  value={foodTypeFilter}
                  onChange={(event) => setFoodTypeFilter(event.target.value)}
                  aria-label="Filter by food type"
                >
                  <option value="">All dietary types</option>
                  <option value="Vegetarian">Vegetarian</option>
                  {user?.foodPreference !== "Vegetarian" && (
                    <option value="Non-Vegetarian">Non-Vegetarian</option>
                  )}
                </select>
                <select
                  value={regionFilter}
                  onChange={(event) => setRegionFilter(event.target.value)}
                  aria-label="Filter by Indian region"
                >
                  <option value="">All regions</option>
                  <option value="South Indian">South Indian</option>
                  <option value="North Indian">North Indian</option>
                </select>
                <select
                  value={nutritionFilter}
                  onChange={(event) => setNutritionFilter(event.target.value)}
                  aria-label="Filter foods by nutrition"
                >
                  <option value="">All nutrition</option>
                  <option value="protein-rich">Protein-rich</option>
                  <option value="low-calorie">Low-calorie</option>
                  <option value="high-carbohydrate">High-carbohydrate</option>
                </select>
              </div>
              {foodsError && <div className="alert-error">{foodsError}</div>}
              {foodsLoading && !foods.length ? (
                <div className="builder-empty"><span className="loading-dot" /> Loading foods from MongoDB...</div>
              ) : foods.length ? (
                <>
                  <div className="builder-food-grid">
                    {foods.map((food) => (
                      <FoodCard key={foodId(food)} food={food} onAdd={addFood} />
                    ))}
                  </div>
                  {foods.length < foodTotalHits && (
                    <button
                      type="button"
                      className="btn-secondary builder-load-more"
                      disabled={foodsLoading}
                      onClick={() => setFoodPage((page) => page + 1)}
                    >
                      {foodsLoading ? "Loading..." : "Load more foods"}
                    </button>
                  )}
                </>
              ) : (
                <div className="builder-empty">
                  <Utensils size={23} />
                  <strong>No matching food records</strong>
                  <span>Add more Indian foods with this meal category and nutrition data.</span>
                </div>
              )}
            </section>
          </div>

          <aside className="meal-builder-aside">
            <section className="card builder-basket">
              <div className="card-header-row">
                <div>
                  <h2>3. Your meal</h2>
                  <p className="muted-sm">{basket.length} item{basket.length === 1 ? "" : "s"}</p>
                </div>
                {basket.length > 0 && (
                  <button type="button" className="icon-btn danger" onClick={clearBuilder} title="Clear meal">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="custom-meal-name">Meal name (optional)</label>
                <input
                  id="custom-meal-name"
                  value={mealTitle}
                  onChange={(event) => setMealTitle(event.target.value)}
                  placeholder="e.g. Paneer power bowl"
                  maxLength={100}
                />
              </div>
              {basket.length ? (
                <ul className="builder-basket-list">
                  {basket.map((entry) => (
                    <li key={entry.key}>
                      <div className="builder-basket-food">
                        <strong>{entry.food.description}</strong>
                        <span className="muted-sm">
                          {Math.round(foodNutrition(entry.food, entry.grams).calories)} kcal
                        </span>
                      </div>
                      <label className="builder-quantity">
                        <span className="sr-only">Quantity in grams for {entry.food.description}</span>
                        <input
                          type="number"
                          min="1"
                          max="2000"
                          value={entry.grams}
                          onChange={(event) => updateQuantity(entry.key, event.target.value)}
                        />
                        <span>g</span>
                      </label>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removeFood(entry.key)}
                        aria-label={`Remove ${entry.food.description}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="builder-empty compact">
                  <Plus size={18} />
                  <span>Add foods to see combined nutrition.</span>
                </div>
              )}
              <MacroValues totals={basketTotals} />
              <div className="builder-target-note">
                <div className="builder-progress-heading">
                  <span>Daily calorie target</span>
                  <strong>{dailyTargets.calories ? `${Math.round((basketTotals.calories / dailyTargets.calories) * 100)}%` : "—"}</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(100, dailyTargets.calories ? (basketTotals.calories / dailyTargets.calories) * 100 : 0)}%` }}
                  />
                </div>
                <span className="muted-sm">
                  {Math.round(basketTotals.calories)} of {dailyTargets.calories} kcal
                </span>
              </div>
              <div className="builder-remaining">
                <strong>Remaining today if eaten</strong>
                <span>{Math.round(remainingAfterMeal.calories)} kcal · P {remainingAfterMeal.protein.toFixed(1)}g</span>
                <span>C {remainingAfterMeal.carbs.toFixed(1)}g · F {remainingAfterMeal.fats.toFixed(1)}g</span>
                <small>Only “Add to Today’s Meals” records this meal as consumed.</small>
              </div>
              <div className="builder-planner-select">
                <label>
                  Plan day
                  <select value={selectedDay} onChange={(event) => setSelectedDay(event.target.value)}>
                    {DAYS.map((day) => <option key={day}>{day}</option>)}
                  </select>
                </label>
                <label>
                  Week starts
                  <input
                    type="date"
                    value={weekStart}
                    onChange={(event) => setWeekStart(getMondayDate(new Date(`${event.target.value}T12:00:00`)))}
                  />
                </label>
              </div>
              <div className="builder-action-stack">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!basket.length || Boolean(savingAction)}
                  onClick={saveCustomMeal}
                >
                  <Heart size={16} /> {savingAction === "custom" ? "Saving..." : "Save as My Custom Meal"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!basket.length || Boolean(savingAction)}
                  onClick={addMealToPlan}
                >
                  <CalendarPlus size={16} /> {savingAction === "plan" ? "Adding..." : "Add to Weekly Planner"}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!basket.length || Boolean(savingAction)}
                  onClick={addMealToToday}
                >
                  <Check size={16} /> {savingAction === "today" ? "Recording..." : "Add to Today’s Meals"}
                </button>
              </div>
            </section>
          </aside>

          <section className="card builder-saved-section">
            <div className="card-header-row">
              <div>
                <h2>My saved custom meals</h2>
                <p className="muted-sm">Saved separately from planned and consumed meals.</p>
              </div>
              <span className="badge">{savedMeals.length} saved</span>
            </div>
            {savedMeals.length ? (
              <div className="builder-saved-grid">
                {savedMeals.map((meal) => (
                  <article className="builder-saved-card" key={meal._id}>
                    <div className="item-card-header">
                      <div>
                        <h3>{meal.title}</h3>
                        <span className="muted-sm">{meal.category} · {meal.items.length} foods</span>
                      </div>
                      <button
                        type="button"
                        className={`icon-btn ${meal.isFavorite ? "fav-active" : ""}`}
                        onClick={() => toggleFavorite(meal)}
                        title={meal.isFavorite ? "Remove from favorites" : "Save to favorites"}
                        aria-label={meal.isFavorite ? "Remove from favorites" : "Save to favorites"}
                      >
                        <Heart size={17} fill={meal.isFavorite ? "currentColor" : "none"} />
                      </button>
                    </div>
                    <div className="macro-row">
                      <span>{meal.calories} kcal</span>
                      <span>P {meal.protein}g</span>
                      <span>C {meal.carbs}g</span>
                      <span>F {meal.fats}g</span>
                    </div>
                    <p className="muted-sm">
                      {meal.items.map((item) => `${item.name} ${item.grams}g`).join(" · ")}
                    </p>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={savedLoadingId === meal._id}
                      onClick={() => loadSavedMeal(meal)}
                    >
                      <ChefHat size={15} />
                      {savedLoadingId === meal._id ? "Loading..." : "Load into builder"}
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="builder-empty compact">Save a meal to find it here next time.</div>
            )}
          </section>

          <section className="card builder-today-section">
            <div className="card-header-row">
              <div>
                <h2>Today’s consumed meals</h2>
                <p className="muted-sm">Recommendations and saved meals do not appear here until confirmed.</p>
              </div>
              <span className="badge">{todayMeals.length} recorded</span>
            </div>
            {todayMeals.length ? (
              <div className="compact-list">
                {todayMeals.map((meal) => (
                  <div className="compact-item" key={meal._id}>
                    <div>
                      <strong>{meal.name}</strong>
                      <span className="muted-sm">{meal.category}</span>
                    </div>
                    <span className="macro-pill">{meal.calories} kcal</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="builder-empty compact">No meals recorded as eaten today.</div>
            )}
          </section>
        </div>
      ) : (
        <div className="page-container">
          <section className="card suggestion-controls">
            <div>
              <h2>Smart Indian meal suggestions</h2>
              <p className="muted-sm">
                Based on your goals, remaining nutrition, preference, allergies, disliked foods, workout time and recently eaten meals.
              </p>
            </div>
            <div className="smart-controls">
              <label>
                Plan day
                <select value={selectedDay} onChange={(event) => setSelectedDay(event.target.value)}>
                  {DAYS.map((day) => <option key={day}>{day}</option>)}
                </select>
              </label>
              <label>
                Week starts
                <input
                  type="date"
                  value={weekStart}
                  onChange={(event) => setWeekStart(getMondayDate(new Date(`${event.target.value}T12:00:00`)))}
                />
              </label>
              <button
                type="button"
                className="btn-primary"
                disabled={suggestionsLoading}
                onClick={() => generateSuggestions()}
              >
                <Sparkles size={16} />
                {suggestionsLoading ? "Generating..." : "Generate Suggestions"}
              </button>
            </div>
            {suggestionMeta?.remainingNutrition && (
              <div className="suggestion-remaining">
                Remaining today: {Math.round(suggestionMeta.remainingNutrition.calories)} kcal · P{" "}
                {Number(suggestionMeta.remainingNutrition.protein).toFixed(1)}g · C{" "}
                {Number(suggestionMeta.remainingNutrition.carbs).toFixed(1)}g · F{" "}
                {Number(suggestionMeta.remainingNutrition.fats).toFixed(1)}g
              </div>
            )}
            {suggestionMeta?.excludedSavedMealCount > 0 && (
              <p className="muted-sm">
                {suggestionMeta.excludedSavedMealCount} saved custom meal(s) were excluded because their foods no longer meet your current diet, allergy, or food-record rules.
              </p>
            )}
            {suggestionsError && <div className="alert-error">{suggestionsError}</div>}
          </section>

          {suggestions.length ? (
            suggestions.map((group) => (
              <section className="card suggestion-group" key={group.key}>
                <div className="card-header-row">
                  <div>
                    <h2>{group.label} suggestions</h2>
                    <p className="muted-sm">Different MongoDB-backed combinations ranked for your remaining targets.</p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={suggestionsLoading}
                    onClick={() => generateSuggestions(group.key)}
                  >
                    <RefreshCw size={15} /> Refresh category
                  </button>
                </div>
                {group.options.length ? (
                  <div className="suggestion-option-grid">
                    {group.options.map((option, index) => (
                      <article className="suggestion-option-card" key={`${group.key}-${option.id}-${index}`}>
                        <div className="item-card-header">
                          <div>
                            <span className="suggestion-slot">{option.mealType}</span>
                            <h3>{option.title}</h3>
                          </div>
                          <div className="suggestion-tags">
                            {option.source === "saved-custom-meal" && (
                              <span className="badge">Saved meal</span>
                            )}
                            <span className={`tag ${option.foodType === "Vegetarian" ? "tag-veg" : "tag-nonveg"}`}>
                              {option.foodType}
                            </span>
                          </div>
                        </div>
                        <MacroValues totals={option.totals} />
                        <p className="suggestion-reason">{option.reason}</p>
                        <ul className="rec-items-list">
                          {option.items.map((item, itemIndex) => (
                            <li key={`${item.foodId}-${itemIndex}`}>
                              <span>{item.name} · {item.grams}g</span>
                              <span>{Math.round(item.calories)} kcal</span>
                            </li>
                          ))}
                        </ul>
                        <div className="suggestion-actions">
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={Boolean(workingOption)}
                            onClick={() => showAnotherOption(group.key, index, option)}
                          >
                            <RefreshCw size={14} />
                            {workingOption === `${group.key}-${index}` ? "Finding..." : "Show Another Option"}
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={Boolean(workingOption)}
                            onClick={() => favoriteSuggestion(option)}
                            title="Save to favorites"
                            aria-label="Save to favorites"
                          >
                            <Heart size={17} />
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={Boolean(workingOption)}
                            onClick={() => addSuggestionToPlan(option)}
                          >
                            <CalendarPlus size={14} /> Add to Weekly Planner
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={Boolean(workingOption)}
                            onClick={() => replacePlannedMeal(option)}
                          >
                            Replace This Meal
                          </button>
                          <button
                            type="button"
                            className="btn-primary"
                            disabled={Boolean(workingOption)}
                            onClick={() => markSuggestionEaten(option)}
                          >
                            <Check size={14} />
                            {workingOption === `eaten-${option.id}` ? "Recording..." : "Mark as Eaten"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="builder-empty compact">No suitable records tagged for this category. Add more foods to MongoDB.</div>
                )}
              </section>
            ))
          ) : (
            <section className="card builder-empty">
              <Sparkles size={25} />
              <strong>Suggestions are ready when you are</strong>
              <span>Generate several varied options from your Indian food records.</span>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default MealBuilder;
