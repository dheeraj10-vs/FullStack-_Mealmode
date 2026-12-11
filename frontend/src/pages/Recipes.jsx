import { useEffect, useState } from "react";
import { Plus, Heart, Pencil, Trash2, Clock } from "lucide-react";
import api from "../services/api";
import useAuth from "../hooks/useAuth";

const emptyForm = {
  title: "",
  foodType: "Vegetarian",
  prepTime: 20,
  calories: "",
  protein: "",
  carbs: "",
  fats: "",
  ingredients: "",
  instructions: "",
};

const Recipes = () => {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [error, setError] = useState("");

  const fetchRecipes = async () => {
    try {
      const query = onlyFavorites
        ? "?favorites=true&kind=recipe"
        : "?kind=recipe";
      const { data } = await api.get(`/recipes${query}`);
      setRecipes(data);
    } catch (err) {
      setError("Failed to load recipes");
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, [onlyFavorites]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const payload = {
      ...form,
      ingredients: form.ingredients
        .split(",")
        .map((i) => i.trim())
        .filter(Boolean),
    };

    try {
      if (editingId) {
        await api.put(`/recipes/${editingId}`, payload);
        setEditingId(null);
      } else {
        await api.post("/recipes", payload);
      }
      setForm(emptyForm);
      fetchRecipes();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save recipe");
    }
  };

  const handleEdit = (recipe) => {
    setEditingId(recipe._id);
    setForm({
      title: recipe.title,
      foodType: recipe.foodType,
      prepTime: recipe.prepTime,
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fats: recipe.fats,
      ingredients: recipe.ingredients.join(", "),
      instructions: recipe.instructions,
    });
  };

  const handleToggleFavorite = async (id) => {
    try {
      await api.patch(`/recipes/${id}/favorite`);
      fetchRecipes();
    } catch (err) {
      setError("Failed to update favorite");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/recipes/${id}`);
      fetchRecipes();
    } catch (err) {
      setError("Failed to delete recipe");
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Recipe Management</h1>
          <p className="muted">Create, edit, and save your favorite fitness recipes</p>
        </div>
        <button
          className={`btn-secondary ${onlyFavorites ? "active-filter" : ""}`}
          onClick={() => setOnlyFavorites(!onlyFavorites)}
        >
          <Heart size={16} />
          <span>{onlyFavorites ? "Show All" : "Favorites Only"}</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <h2>{editingId ? "Edit Recipe" : "Create Recipe"}</h2>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Recipe Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Paneer Quinoa Bowl"
              required
            />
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
            <label>Prep Time (mins)</label>
            <input
              type="number"
              min="1"
              value={form.prepTime}
              onChange={(e) => setForm({ ...form, prepTime: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Calories</label>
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
              value={form.protein}
              onChange={(e) => setForm({ ...form, protein: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Carbs (g)</label>
            <input
              type="number"
              min="0"
              value={form.carbs}
              onChange={(e) => setForm({ ...form, carbs: e.target.value })}
            />
          </div>

          <div className="form-group full-span">
            <label>Ingredients (comma separated)</label>
            <input
              type="text"
              value={form.ingredients}
              onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
              placeholder="Paneer, Quinoa, Spinach, Olive Oil"
            />
          </div>

          <div className="form-group full-span">
            <label>Instructions</label>
            <textarea
              rows="3"
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              placeholder="Step by step preparation..."
              required
            />
          </div>

          <div className="form-actions full-span">
            <button type="submit" className="btn-primary">
              <Plus size={16} />
              <span>{editingId ? "Update Recipe" : "Save Recipe"}</span>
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

      <div className="cards-grid">
        {recipes.map((recipe) => (
          <div key={recipe._id} className="item-card">
            <div className="item-card-header">
              <div>
                <h3>{recipe.title}</h3>
                <span className="muted-sm">
                  <Clock size={12} /> {recipe.prepTime} mins &bull; {recipe.foodType}
                </span>
              </div>
              <button
                className={`icon-btn ${recipe.isFavorite ? "fav-active" : ""}`}
                onClick={() => handleToggleFavorite(recipe._id)}
                title="Toggle Favorite"
              >
                <Heart size={18} fill={recipe.isFavorite ? "currentColor" : "none"} />
              </button>
            </div>

            <div className="macro-row">
              <span>{recipe.calories} kcal</span>
              <span>P: {recipe.protein}g</span>
              <span>C: {recipe.carbs}g</span>
            </div>

            {recipe.ingredients.length > 0 && (
              <p className="muted-sm">
                <strong>Ingredients:</strong> {recipe.ingredients.join(", ")}
              </p>
            )}
            <p className="recipe-instructions">{recipe.instructions}</p>

            <div className="card-actions">
              <button className="icon-btn" onClick={() => handleEdit(recipe)} title="Edit">
                <Pencil size={16} />
              </button>
              <button
                className="icon-btn danger"
                onClick={() => handleDelete(recipe._id)}
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Recipes;
