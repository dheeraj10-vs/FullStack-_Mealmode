import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calculator, Dumbbell } from "lucide-react";
import useAuth from "../hooks/useAuth";
import api from "../services/api";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    age: "",
    gender: "male",
    weight: "",
    height: "",
    activityLevel: "moderate",
    fitnessGoal: "Maintain",
    foodPreference: "Both",
    allergies: "",
  });
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register({
        ...form,
        age: Number(form.age),
        weight: Number(form.weight),
        height: Number(form.height),
        allergies: form.allergies
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <Dumbbell size={32} className="brand-icon" />
          <h1>Create Account</h1>
          <p>
            Enter your real body metrics to calculate BMR, TDEE, and personalized
            meals
          </p>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="John Doe"
                required
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                minLength={6}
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
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label>Age (years)</label>
              <input
                type="number"
                min="10"
                max="120"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="e.g. 24"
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
                placeholder="e.g. 68"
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
                placeholder="e.g. 175"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Activity Level</label>
              <select
                value={form.activityLevel}
                onChange={(e) =>
                  setForm({ ...form, activityLevel: e.target.value })
                }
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
                onChange={(e) =>
                  setForm({ ...form, fitnessGoal: e.target.value })
                }
              >
                <option value="Lose Weight">Lose Weight (-500 kcal)</option>
                <option value="Maintain">Maintain (TDEE)</option>
                <option value="Build Muscle">Build Muscle (+350 kcal)</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Food Preference</label>
              <select
                value={form.foodPreference}
                onChange={(e) =>
                  setForm({ ...form, foodPreference: e.target.value })
                }
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Both">Both</option>
              </select>
            </div>

            <div className="form-group">
              <label>Allergies / Avoid (optional)</label>
              <input
                type="text"
                value={form.allergies}
                onChange={(e) =>
                  setForm({ ...form, allergies: e.target.value })
                }
                placeholder="e.g. peanuts, milk, shellfish"
              />
            </div>
          </div>

          {preview && (
            <div className="live-calc-box">
              <div className="live-calc-header">
                <Calculator size={16} />
                <span>Real-Time Mifflin-St Jeor Preview</span>
              </div>
              <div className="live-calc-metrics">
                <div>
                  <span className="muted-sm">BMR</span>
                  <strong>{preview.bmr} kcal</strong>
                </div>
                <div>
                  <span className="muted-sm">TDEE</span>
                  <strong>{preview.tdee} kcal</strong>
                </div>
                <div>
                  <span className="muted-sm">Daily Target</span>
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
                Macros: P {preview.dailyProteinTarget}g &bull; C{" "}
                {preview.dailyCarbsTarget}g &bull; F {preview.dailyFatsTarget}g
              </p>
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading
              ? "Calculating & Creating Account..."
              : "Calculate My Targets & Register"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
