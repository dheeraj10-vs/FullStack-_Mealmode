import { useEffect, useState } from "react";
import { Calculator } from "lucide-react";
import useAuth from "../hooks/useAuth";
import api from "../services/api";
import { getNextWeekStart } from "../utils/dateUtils";

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    age: user?.age ?? "",
    gender: user?.gender || "male",
    weight: user?.weight ?? "",
    height: user?.height ?? "",
    activityLevel: user?.activityLevel || "moderate",
    fitnessGoal: user?.fitnessGoal || "Maintain",
    foodPreference: user?.foodPreference || "Both",
    workoutTiming: user?.workoutTiming || "evening",
    allergies: Array.isArray(user?.allergies) ? user.allergies.join(", ") : "",
    dislikedFoods: Array.isArray(user?.dislikedFoods)
      ? user.dislikedFoods.join(", ")
      : "",
  });
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const a = Number(form.age);
    const w = Number(form.weight);
    const h = Number(form.height);
    if (!form.age || !form.weight || !form.height || a < 10 || w < 20 || h < 80) {
      setPreview(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post("/nutrition/calculate", {
          age: a,
          gender: form.gender,
          weight: w,
          height: h,
          activityLevel: form.activityLevel,
          fitnessGoal: form.fitnessGoal,
          foodPreference: form.foodPreference,
          workoutTiming: form.workoutTiming,
        });
        setPreview(data);
      } catch {
        setPreview(null);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [
    form.age,
    form.gender,
    form.weight,
    form.height,
    form.activityLevel,
    form.fitnessGoal,
    form.foodPreference,
    form.workoutTiming,
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);
    try {
      const previousPreference = user?.foodPreference || "Both";
      await updateProfile({
        name: form.name,
        age: Number(form.age),
        gender: form.gender,
        weight: Number(form.weight),
        height: Number(form.height),
        activityLevel: form.activityLevel,
        fitnessGoal: form.fitnessGoal,
        foodPreference: form.foodPreference,
        allergies: form.allergies
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        dislikedFoods: form.dislikedFoods
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        recalculateTargets: true,
      });
      setMessage(
        "Profile updated and BMR / TDEE / daily calorie targets recalculated from your metrics!"
      );

      if (
        previousPreference !== form.foodPreference &&
        window.confirm(
          `Food preference changed to ${form.foodPreference}. Regenerate future weekly meal suggestions only? Past meals, recipes, nutrition logs, and saved plans will be preserved.`
        )
      ) {
        try {
          const weekStart = getNextWeekStart();
          const { data: savedPlans } = await api.get(
            `/meal-plans?weekStart=${weekStart}`
          );
          const hasSavedWeek = savedPlans.some(
            (plan) => plan.weekStart === weekStart
          );
          const replaceExisting =
            hasSavedWeek &&
            window.confirm(
              `A plan already exists for the week starting ${weekStart}. Replace that planned week only? Other weeks and consumed history will be preserved.`
            );
          if (hasSavedWeek && !replaceExisting) {
            setMessage(
              `Preference saved. The existing plan for ${weekStart} was left unchanged.`
            );
            return;
          }
          const { data } = await api.post("/meal-plans/recommend", {
            scope: "week",
            weekStart,
            variationSeed: Date.now() % 100000,
          });
          await api.post("/meal-plans/apply-recommendations", {
            scope: "week",
            weekStart,
            days: data.recommendation.days,
            replaceExisting,
          });
          setMessage(
            `Food preference saved permanently. A ${form.foodPreference} plan was generated for the week starting ${weekStart}; existing plans and meal history were preserved.`
          );
        } catch (regenError) {
          setError(
            regenError.response?.data?.message ||
              "Preference saved, but future meal plans could not be regenerated"
          );
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>User Profile &amp; Calorie Engine</h1>
          <p className="muted">
            Your BMR, TDEE, and daily macro targets recalculate automatically from
            your entered metrics
          </p>
        </div>
      </div>

      <div className="card">
        {message && <div className="alert-info">{message}</div>}
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>Age (years)</label>
            <input
              type="number"
              min="10"
              max="120"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Weight (kg)</label>
            <input
              type="number"
              min="20"
              max="350"
              step="0.1"
              value={form.weight}
              onChange={(e) => setForm({ ...form, weight: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Height (cm)</label>
            <input
              type="number"
              min="80"
              max="260"
              value={form.height}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Activity Level</label>
            <select
              value={form.activityLevel}
              onChange={(e) => setForm({ ...form, activityLevel: e.target.value })}
            >
              <option value="sedentary">Sedentary (×1.2)</option>
              <option value="light">Lightly Active (×1.375)</option>
              <option value="moderate">Moderately Active (×1.55)</option>
              <option value="active">Very Active (×1.725)</option>
              <option value="very_active">Athlete / Extra Active (×1.9)</option>
            </select>
          </div>

          <div className="form-group">
            <label>Fitness Goal</label>
            <select
              value={form.fitnessGoal}
              onChange={(e) => setForm({ ...form, fitnessGoal: e.target.value })}
            >
              <option value="Lose Weight">Lose Weight (-500 kcal)</option>
              <option value="Maintain">Maintain (TDEE)</option>
              <option value="Build Muscle">Build Muscle (+350 kcal)</option>
            </select>
          </div>

          <div className="form-group">
            <label>Food Preference</label>
            <select
              value={form.foodPreference}
              onChange={(e) => setForm({ ...form, foodPreference: e.target.value })}
            >
              <option value="Vegetarian">Vegetarian</option>
              <option value="Non-Vegetarian">Non-Vegetarian</option>
              <option value="Both">Both</option>
            </select>
          </div>

          <div className="form-group">
            <label>Workout Time</label>
            <select
              value={form.workoutTiming}
              onChange={(e) =>
                setForm({ ...form, workoutTiming: e.target.value })
              }
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="none">No regular workout time</option>
            </select>
          </div>

          <div className="form-group full-span">
            <label>Allergies / Exclusions (comma-separated)</label>
            <input
              type="text"
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              placeholder="e.g. peanuts, shellfish, dairy"
            />
          </div>

          <div className="form-group full-span">
            <label>Disliked foods (comma-separated)</label>
            <input
              type="text"
              value={form.dislikedFoods}
              onChange={(e) => setForm({ ...form, dislikedFoods: e.target.value })}
              placeholder="e.g. bitter gourd, mushrooms"
            />
            <span className="muted-sm">These foods are excluded from search and suggestions.</span>
          </div>

          {preview && (
            <div className="live-calc-box full-span">
              <div className="live-calc-header">
                <Calculator size={16} />
                <span>Live Recalculated Nutrition Targets</span>
              </div>
              <div className="live-calc-metrics">
                <div>
                  <span className="muted-sm">BMR</span>
                  <strong>{preview.bmr} kcal</strong>
                </div>
                <div>
                  <span className="muted-sm">TDEE (×{preview.activityMultiplier})</span>
                  <strong>{preview.tdee} kcal</strong>
                </div>
                <div>
                  <span className="muted-sm">Daily Calorie Target</span>
                  <strong className="accent-text">
                    {preview.dailyCalorieTarget} kcal
                  </strong>
                </div>
                <div>
                  <span className="muted-sm">BMI</span>
                  <strong>
                    {preview.bmi?.value} ({preview.bmi?.category})
                  </strong>
                </div>
              </div>
              <p className="muted-sm" style={{ marginTop: "0.5rem" }}>
                {preview.bmrFormula} &bull; Targets: Protein{" "}
                {preview.dailyProteinTarget}g, Carbs {preview.dailyCarbsTarget}g,
                Fats {preview.dailyFatsTarget}g
              </p>
            </div>
          )}

          <div className="form-actions full-span">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Recalculating & Saving..." : "Save & Recalculate Targets"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
