import { useEffect, useState } from "react";
import api from "../services/api";
import useAuth from "../hooks/useAuth";
import { formatShortDate, getTodayDate } from "../utils/dateUtils";

const NutritionTracker = () => {
  const { user } = useAuth();
  const [weekly, setWeekly] = useState([]);
  const [form, setForm] = useState({
    date: getTodayDate(),
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
    waterIntake: "",
  });
  const [message, setMessage] = useState("");

  const fetchWeekly = async () => {
    try {
      const { data } = await api.get("/nutrition/weekly");
      setWeekly(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchWeekly();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      await api.post("/nutrition", form);
      setMessage("Nutrition log saved!");
      fetchWeekly();
    } catch (err) {
      setMessage("Failed to save nutrition log");
    }
  };

  const maxCalories = Math.max(
    user?.dailyCalorieTarget || 2200,
    ...weekly.map((d) => d.calories),
    1
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Nutrition Tracker</h1>
          <p className="muted">Track daily targets and 7-day calorie &amp; macro trends</p>
        </div>
      </div>

      <div className="card">
        <h2>7-Day Calorie Chart</h2>
        <div className="bar-chart">
          {weekly.map((day) => {
            const heightPct = Math.round((day.calories / maxCalories) * 100);
            return (
              <div key={day.date} className="bar-col">
                <span className="bar-value">{day.calories}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ height: `${heightPct}%` }}
                    title={`${day.calories} kcal`}
                  />
                </div>
                <span className="bar-label">{formatShortDate(day.date)}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2>Log Daily Nutrition</h2>
        {message && <div className="alert-info">{message}</div>}
        <form onSubmit={handleSubmit} className="form-grid">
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

          <div className="form-group">
            <label>Fats (g)</label>
            <input
              type="number"
              min="0"
              value={form.fats}
              onChange={(e) => setForm({ ...form, fats: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Water Intake (L)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.waterIntake}
              onChange={(e) => setForm({ ...form, waterIntake: e.target.value })}
            />
          </div>

          <div className="form-actions full-span">
            <button type="submit" className="btn-primary">
              Save Daily Log
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NutritionTracker;
