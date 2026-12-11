import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import api from "../services/api";
import useAuth from "../hooks/useAuth";
import { getMondayDate } from "../utils/dateUtils";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const MEAL_TYPES = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Pre-workout",
  "Post-workout",
  "Evening Snack",
  "Dinner",
];
const REGENERABLE_MEAL_TYPES = MEAL_TYPES.filter(
  (mealType) => mealType !== "Evening Snack"
);

function shiftWeek(weekStart, amount) {
  const date = new Date(`${weekStart}T12:00:00`);
  date.setDate(date.getDate() + amount * 7);
  return getMondayDate(date);
}

function emptyDay(day) {
  return { day, meals: [], totals: { calories: 0, protein: 0, carbs: 0, fats: 0 } };
}

function fromSavedPlan(plan) {
  return {
    mealType: plan.mealType,
    title: plan.title,
    foodType: plan.foodType,
    mainFoodId: plan.mainFoodId,
    proteinSource: plan.proteinSource,
    items: plan.items || [],
    totals: {
      calories: plan.calories || 0,
      protein: plan.protein || 0,
      carbs: plan.carbs || 0,
      fats: plan.fats || 0,
    },
    targetCalories: plan.targetCalories || 0,
  };
}

function savedDays(plans) {
  return DAYS.map((day) => {
    const uniqueByMealType = new Map();
    plans
      .filter((plan) => plan.day === day)
      .sort((a, b) => Number(Boolean(b.weekStart)) - Number(Boolean(a.weekStart)))
      .forEach((plan) => {
        if (!uniqueByMealType.has(plan.mealType)) {
          uniqueByMealType.set(plan.mealType, fromSavedPlan(plan));
        }
      });
    const meals = Array.from(uniqueByMealType.values())
      .sort((a, b) => MEAL_TYPES.indexOf(a.mealType) - MEAL_TYPES.indexOf(b.mealType));
    const totals = meals.reduce(
      (sum, meal) => ({
        calories: sum.calories + meal.totals.calories,
        protein: sum.protein + meal.totals.protein,
        carbs: sum.carbs + meal.totals.carbs,
        fats: sum.fats + meal.totals.fats,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );
    return { day, meals, totals };
  });
}

const WeeklyPlanner = () => {
  const { user } = useAuth();
  const [weekStart, setWeekStart] = useState(() => getMondayDate());
  const [plans, setPlans] = useState([]);
  const [previewDays, setPreviewDays] = useState(null);
  const [scope, setScope] = useState("week");
  const [targetDay, setTargetDay] = useState("Monday");
  const [targetMealType, setTargetMealType] = useState("Breakfast");
  const [form, setForm] = useState({
    day: "Monday",
    mealType: "Breakfast",
    title: "",
    foodType: "Vegetarian",
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
  });
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPlans = async () => {
    try {
      const { data } = await api.get(
        `/meal-plans?weekStart=${encodeURIComponent(weekStart)}`
      );
      setPlans(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load weekly meal plan");
    }
  };

  useEffect(() => {
    setPreviewDays(null);
    fetchPlans();
  }, [weekStart]);

  const displayedDays = useMemo(
    () => previewDays || savedDays(plans),
    [previewDays, plans]
  );

  const handleGenerate = async (targetScope, day, mealType) => {
    const seed = Date.now() + Math.floor(Math.random() * 100000);
    setError("");
    setInfoMsg("");
    setLoading(true);
    try {
      const { data } = await api.post("/meal-plans/recommend", {
        scope: targetScope,
        weekStart,
        day,
        mealType,
        variationSeed: seed,
      });
      setScope(targetScope);
      if (targetScope === "week") {
        setPreviewDays(data.recommendation.days);
      } else {
        const nextDays = previewDays
          ? [...previewDays]
          : savedDays(plans);
        const nextDay = data.recommendation.days[0];
        nextDays[DAYS.indexOf(day)] = nextDay;
        setPreviewDays(nextDays);
        setTargetDay(day);
        if (targetScope === "meal") setTargetMealType(mealType);
      }
      setInfoMsg(
        targetScope === "week"
          ? "Your varied 7-day plan is ready to review."
          : `${day}${targetScope === "meal" ? ` ${mealType}` : ""} regenerated. Other saved days and meals were preserved.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not generate the plan. Add more suitable Indian food records and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSavePlan = async () => {
    if (!previewDays) return;
    const selectedDay = previewDays.find((day) => day.day === targetDay);
    const targetPlans =
      scope === "week"
        ? plans
        : plans.filter((plan) => plan.day === targetDay);
    const hasExisting =
      scope === "week"
        ? targetPlans.length > 0
        : scope === "meal"
          ? targetPlans.some((plan) => plan.mealType === targetMealType)
          : targetPlans.length > 0;
    if (
      hasExisting &&
      !window.confirm(
        `Replace saved ${scope === "week" ? "entries in this week" : scope === "day" ? `${targetDay}'s meals` : `${targetDay} ${targetMealType}`} only? All other planned meals and consumed history will be preserved.`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setInfoMsg("");
    try {
      await api.post("/meal-plans/apply-recommendations", {
        scope,
        weekStart,
        day: targetDay,
        mealType: targetMealType,
        days: scope === "week" ? previewDays : [selectedDay],
        replaceExisting: hasExisting,
      });
      await fetchPlans();
      setPreviewDays(null);
      setInfoMsg("Planned meals saved. Your consumed meal history was not changed.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save planned meals");
    } finally {
      setSaving(false);
    }
  };

  const handleManualSubmit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post("/meal-plans", {
        ...form,
        weekStart,
      });
      setForm((current) => ({
        ...current,
        title: "",
        calories: "",
        protein: "",
        carbs: "",
        fats: "",
      }));
      await fetchPlans();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add meal plan");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/meal-plans/${id}`);
      await fetchPlans();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove planned meal");
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>7-Day Indian Fitness Meal Planner</h1>
          <p className="muted">
            Personalized to {user?.dailyCalorieTarget} kcal, {user?.fitnessGoal},
            {` ${user?.activityLevel} activity`}, {user?.workoutTiming || "evening"}{" "}
            workouts, and {user?.foodPreference} preference.
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {infoMsg && <div className="alert-info">{infoMsg}</div>}

      <div className="card">
        <div className="card-header-row">
          <div className="smart-controls">
            <button
              type="button"
              className="btn-secondary"
              aria-label="Previous week"
              onClick={() => setWeekStart((value) => shiftWeek(value, -1))}
            >
              <ChevronLeft size={16} />
            </button>
            <strong>Week of {weekStart}</strong>
            <button
              type="button"
              className="btn-secondary"
              aria-label="Next week"
              onClick={() => setWeekStart((value) => shiftWeek(value, 1))}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="smart-controls">
            <button
              type="button"
              className="btn-primary"
              disabled={loading}
              onClick={() => handleGenerate("week")}
            >
              <Sparkles size={16} />
              <span>{loading && scope === "week" ? "Generating..." : "Generate 7-Day Plan"}</span>
            </button>
            {previewDays && (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={saving}
                  onClick={handleSavePlan}
                >
                  <Save size={16} />
                  <span>{saving ? "Saving..." : "Save Plan"}</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setPreviewDays(null)}
                >
                  Discard Preview
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {displayedDays.map((dayPlan) => (
        <section className="card" key={dayPlan.day}>
          <div className="card-header-row">
            <div>
              <h2>{dayPlan.day}</h2>
              <div className="macro-row">
                <span>{dayPlan.totals?.calories || 0} kcal</span>
                <span>P: {Number(dayPlan.totals?.protein || 0).toFixed(1)}g</span>
                <span>C: {Number(dayPlan.totals?.carbs || 0).toFixed(1)}g</span>
                <span>F: {Number(dayPlan.totals?.fats || 0).toFixed(1)}g</span>
              </div>
              {dayPlan.targets && (
                <p className="muted-sm">
                  Target: {dayPlan.targets.calories} kcal · P{" "}
                  {dayPlan.targets.protein}g · C {dayPlan.targets.carbs}g · F{" "}
                  {dayPlan.targets.fats}g
                </p>
              )}
            </div>
            <button
              type="button"
              className="btn-secondary"
              disabled={loading}
              onClick={() => handleGenerate("day", dayPlan.day)}
            >
              <RefreshCw size={15} />
              Regenerate day
            </button>
          </div>

          <div className="cards-grid">
            {MEAL_TYPES.map((mealType) => {
              const meal = dayPlan.meals?.find((item) => item.mealType === mealType);
              return (
                <article className="item-card" key={`${dayPlan.day}-${mealType}`}>
                  <div className="item-card-header">
                    <h3>{mealType}</h3>
                    {REGENERABLE_MEAL_TYPES.includes(mealType) && (
                      <button
                        type="button"
                        className="icon-btn"
                        title={`Regenerate ${dayPlan.day} ${mealType}`}
                        aria-label={`Regenerate ${dayPlan.day} ${mealType}`}
                        disabled={loading}
                        onClick={() => handleGenerate("meal", dayPlan.day, mealType)}
                      >
                        <RefreshCw size={15} />
                      </button>
                    )}
                  </div>
                  {meal ? (
                    <>
                      <p className="planner-title">{meal.title}</p>
                      <span className={`tag ${meal.foodType === "Vegetarian" ? "tag-veg" : "tag-nonveg"}`}>
                        {meal.foodType}
                      </span>
                      <div className="macro-row">
                        <span>{meal.totals?.calories ?? meal.calories ?? 0} kcal</span>
                        <span>P: {Number(meal.totals?.protein ?? meal.protein ?? 0).toFixed(1)}g</span>
                        <span>C: {Number(meal.totals?.carbs ?? meal.carbs ?? 0).toFixed(1)}g</span>
                        <span>F: {Number(meal.totals?.fats ?? meal.fats ?? 0).toFixed(1)}g</span>
                      </div>
                      {meal.items?.length > 0 && (
                        <ul className="rec-items-list">
                          {meal.items.map((item, index) => (
                            <li key={`${item.foodId || item.food || item.name}-${index}`}>
                              {item.name} — {item.grams}g ({item.calories} kcal)
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="muted-sm">No meal planned</p>
                  )}
                  {plans
                    .filter(
                      (plan) =>
                        plan.day === dayPlan.day &&
                        plan.mealType === mealType &&
                        plan._id
                    )
                    .map((plan) => (
                      <button
                        key={plan._id}
                        type="button"
                        className="icon-btn danger"
                        title="Remove saved plan"
                        onClick={() => handleDelete(plan._id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    ))}
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <div className="card">
        <h2>Manual Planned Meal</h2>
        <form onSubmit={handleManualSubmit} className="form-grid">
          <div className="form-group">
            <label>Day</label>
            <select
              value={form.day}
              onChange={(event) => setForm({ ...form, day: event.target.value })}
            >
              {DAYS.map((day) => <option key={day}>{day}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Meal type</label>
            <select
              value={form.mealType}
              onChange={(event) =>
                setForm({ ...form, mealType: event.target.value })
              }
            >
              {MEAL_TYPES.map((mealType) => <option key={mealType}>{mealType}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Meal title</label>
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Food type</label>
            <select
              value={form.foodType}
              onChange={(event) =>
                setForm({ ...form, foodType: event.target.value })
              }
            >
              <option>Vegetarian</option>
              {user?.foodPreference !== "Vegetarian" && (
                <option>Non-Vegetarian</option>
              )}
            </select>
          </div>
          {["calories", "protein", "carbs", "fats"].map((field) => (
            <div className="form-group" key={field}>
              <label>{field[0].toUpperCase() + field.slice(1)}</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={form[field]}
                onChange={(event) =>
                  setForm({ ...form, [field]: event.target.value })
                }
              />
            </div>
          ))}
          <div className="form-actions full-span">
            <button type="submit" className="btn-primary">
              <Plus size={16} />
              Add to Weekly Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WeeklyPlanner;
