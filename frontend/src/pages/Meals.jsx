import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, Database } from "lucide-react";
import api from "../services/api";
import useAuth from "../hooks/useAuth";
import { getTodayDate } from "../utils/dateUtils";

const emptyForm = {
  name: "",
  category: "Lunch",
  foodType: "Vegetarian",
  calories: "",
  protein: "",
  carbs: "",
  fats: "",
  date: getTodayDate(),
  notes: "",
};

const Meals = () => {
  const { user } = useAuth();
  const [meals, setMeals] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filterType, setFilterType] = useState("Both");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [indianQuery, setIndianQuery] = useState("");
  const [indianResults, setIndianResults] = useState([]);
  const [indianLoading, setIndianLoading] = useState(false);
  const [indianError, setIndianError] = useState("");
  const [selectedFood, setSelectedFood] = useState(null);
  const [portionGrams, setPortionGrams] = useState(150);

  const fetchMeals = async () => {
    try {
      const query = filterType !== "Both" ? `?foodType=${filterType}` : "";
      const { data } = await api.get(`/meals${query}`);
      setMeals(data);
    } catch {
      setError("Failed to load meals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeals();
  }, [filterType]);

  useEffect(() => {
    const trimmed = indianQuery.trim();
    if (trimmed.length < 2) {
      setIndianResults([]);
      setIndianError("");
      return;
    }

    const timer = setTimeout(async () => {
      setIndianLoading(true);
      setIndianError("");
      try {
        const { data } = await api.get(
          `/foods/search?q=${encodeURIComponent(trimmed)}&pageSize=10`
        );
        setIndianResults(
          user?.foodPreference === "Vegetarian"
            ? (data.foods || []).filter(
                (food) => food.foodType === "Vegetarian"
              )
            : data.foods || []
        );
      } catch (err) {
        setIndianError(
          err.response?.data?.message || "Failed to search Indian foods"
        );
      } finally {
        setIndianLoading(false);
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [indianQuery, user?.foodPreference]);

  const applyIndianFoodToForm = (food, gramsValue) => {
    const g = Math.max(1, Number(gramsValue) || 100);
    const ratio = g / 100;
    const n = food.nutrientsPer100g || {};
    const lowerDesc = `${food.description} ${food.foodCategory}`.toLowerCase();
    const isNonVeg = food.foodType === "Non-Vegetarian" || [
      "chicken",
      "beef",
      "pork",
      "fish",
      "salmon",
      "tuna",
      "turkey",
      "shrimp",
      "lamb",
      "meat",
      "bacon",
    ].some((t) => lowerDesc.includes(t));

    setForm((prev) => ({
      ...prev,
      name: `${food.description} (${g}g)`,
      foodType: isNonVeg ? "Non-Vegetarian" : "Vegetarian",
      calories: Math.round((n.calories || 0) * ratio),
      protein: Math.round((n.protein || 0) * ratio * 10) / 10,
      carbs: Math.round((n.carbs || 0) * ratio * 10) / 10,
      fats: Math.round((n.fats || 0) * ratio * 10) / 10,
      notes: `Indian food: ${food.description}`,
    }));
  };

  const handleSelectFood = (food) => {
    setSelectedFood(food);
    const defaultG = food.portions?.[0]?.gramWeight || 100;
    setPortionGrams(defaultG);
    applyIndianFoodToForm(food, defaultG);
  };

  const handlePortionChange = (val) => {
    setPortionGrams(val);
    if (selectedFood) {
      applyIndianFoodToForm(selectedFood, val);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await api.put(`/meals/${editingId}`, form);
        setEditingId(null);
      } else {
        await api.post("/meals", form);
      }
      setForm(emptyForm);
      setSelectedFood(null);
      fetchMeals();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save meal");
    }
  };

  const handleEdit = (meal) => {
    setEditingId(meal._id);
    setForm({
      name: meal.name,
      category: meal.category,
      foodType: meal.foodType,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fats: meal.fats,
      date: meal.date,
      notes: meal.notes || "",
    });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/meals/${id}`);
      fetchMeals();
    } catch {
      setError("Failed to delete meal");
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Real-Time Food Search &amp; Meal Tracker</h1>
          <p className="muted">
            Search Indian dishes and ingredients with nutrition values or log custom meals
          </p>
        </div>
        <select
          className="filter-select"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="Both">All Food Types</option>
          <option value="Vegetarian">Vegetarian</option>
          <option value="Non-Vegetarian">Non-Vegetarian</option>
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="card-header-row">
          <h2>
            <Database size={18} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
            Indian Food Search
          </h2>
          {selectedFood && (
            <div className="portion-inline">
              <label htmlFor="portion-grams" className="muted-sm">
                Portion (g):
              </label>
              <input
                id="portion-grams"
                type="number"
                min="1"
                max="2000"
                value={portionGrams}
                onChange={(e) => handlePortionChange(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            value={indianQuery}
            onChange={(e) => setIndianQuery(e.target.value)}
            placeholder="Search Indian foods (e.g., paneer tikka, dal, poha, biryani, idli)..."
          />
        </div>

        {indianError && <div className="alert-error">{indianError}</div>}
        {indianLoading && <p className="muted-sm">Searching Indian foods...</p>}

        {indianResults.length > 0 && (
          <div className="usda-results-list">
            {indianResults.map((food) => {
              const isSelected = selectedFood?.fdcId === food.fdcId;
              return (
                <button
                  key={food.fdcId}
                  type="button"
                  onClick={() => handleSelectFood(food)}
                  className={`usda-result-item ${isSelected ? "selected" : ""}`}
                >
                  <div>
                    <strong>{food.description}</strong>
                    <div className="muted-sm">
                      {food.dataType}
                      {food.brandOwner ? ` • ${food.brandOwner}` : ""} &bull; P:{" "}
                      {food.nutrientsPer100g.protein}g &bull; C:{" "}
                      {food.nutrientsPer100g.carbs}g &bull; F:{" "}
                      {food.nutrientsPer100g.fats}g (per 100g)
                    </div>
                  </div>
                  <span className="macro-pill">
                    {food.nutrientsPer100g.calories} kcal/100g
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <h2>{editingId ? "Edit Meal" : "Add Meal to Tracker"}</h2>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Meal Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Select an Indian food above or type a custom meal"
              required
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="Breakfast">Breakfast</option>
              <option value="Lunch">Lunch</option>
              <option value="Dinner">Dinner</option>
              <option value="Snack">Snack</option>
            </select>
          </div>

          <div className="form-group">
            <label>Food Type</label>
            <select
              value={form.foodType}
              onChange={(e) => setForm({ ...form, foodType: e.target.value })}
            >
              <option value="Vegetarian">Vegetarian</option>
              {user?.foodPreference !== "Vegetarian" && (
                <option value="Non-Vegetarian">Non-Vegetarian</option>
              )}
            </select>
          </div>

          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Calories (kcal)</label>
            <input
              type="number"
              min="0"
              value={form.calories}
              onChange={(e) => setForm({ ...form, calories: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Protein (g)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.protein}
              onChange={(e) => setForm({ ...form, protein: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Carbs (g)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.carbs}
              onChange={(e) => setForm({ ...form, carbs: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Fats (g)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.fats}
              onChange={(e) => setForm({ ...form, fats: e.target.value })}
            />
          </div>

          <div className="form-actions full-span">
            <button type="submit" className="btn-primary">
              <Plus size={16} />
              <span>{editingId ? "Update Meal" : "Add Meal"}</span>
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {loading ? (
        <p className="muted">Loading meals...</p>
      ) : (
        <div className="cards-grid">
          {meals.map((meal) => (
            <div key={meal._id} className="item-card">
              <div className="item-card-header">
                <div>
                  <h3>{meal.name}</h3>
                  <span className="muted-sm">
                    {meal.category} &bull; {meal.date}
                  </span>
                </div>
                <span
                  className={`tag ${
                    meal.foodType === "Vegetarian" ? "tag-veg" : "tag-nonveg"
                  }`}
                >
                  {meal.foodType}
                </span>
              </div>

              <div className="macro-row">
                <span>{meal.calories} kcal</span>
                <span>P: {meal.protein}g</span>
                <span>C: {meal.carbs}g</span>
                <span>F: {meal.fats}g</span>
              </div>

              <div className="card-actions">
                <button className="icon-btn" onClick={() => handleEdit(meal)} title="Edit">
                  <Pencil size={16} />
                </button>
                <button
                  className="icon-btn danger"
                  onClick={() => handleDelete(meal._id)}
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Meals;
