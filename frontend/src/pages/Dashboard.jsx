import { useEffect, useState } from "react";
import { Flame, Beef, Wheat, Droplets, Utensils, ShoppingCart } from "lucide-react";
import api from "../services/api";
import useAuth from "../hooks/useAuth";
import StatCard from "../components/StatCard";
import ProgressBar from "../components/ProgressBar";
import { getTodayDate } from "../utils/dateUtils";

const Dashboard = () => {
  const { user } = useAuth();
  const [meals, setMeals] = useState([]);
  const [groceriesCount, setGroceriesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const today = getTodayDate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [mealsRes, groceriesRes] = await Promise.all([
          api.get(`/meals?date=${today}`),
          api.get("/groceries"),
        ]);
        setMeals(mealsRes.data);
        setGroceriesCount(groceriesRes.data.filter((g) => !g.purchased).length);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [today]);

  const totals = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fats: acc.fats + meal.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name}</h1>
          <p className="muted">
            Goal: {user?.fitnessGoal} &bull; Preference: {user?.foodPreference}
            {user?.bmr ? ` • BMR: ${user.bmr} kcal` : ""}
            {user?.tdee ? ` • TDEE: ${user.tdee} kcal` : ""}
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Calories Today"
          value={`${totals.calories} kcal`}
          subtitle={`Target: ${user?.dailyCalorieTarget || 2200} kcal`}
          icon={Flame}
          accent="#f97316"
        />
        <StatCard
          title="Protein"
          value={`${totals.protein} g`}
          subtitle={`Target: ${user?.dailyProteinTarget || 150} g`}
          icon={Beef}
          accent="#22c55e"
        />
        <StatCard
          title="Carbs"
          value={`${totals.carbs} g`}
          subtitle={`Target: ${user?.dailyCarbsTarget || 220} g`}
          icon={Wheat}
          accent="#3b82f6"
        />
        <StatCard
          title="Fats"
          value={`${totals.fats} g`}
          subtitle={`Target: ${user?.dailyFatsTarget || 70} g`}
          icon={Droplets}
          accent="#eab308"
        />
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2>Daily Nutrition Progress</h2>
          <div className="progress-list">
            <ProgressBar
              label="Calories"
              current={totals.calories}
              target={user?.dailyCalorieTarget || 2200}
              unit="kcal"
              color="#f97316"
            />
            <ProgressBar
              label="Protein"
              current={totals.protein}
              target={user?.dailyProteinTarget || 150}
              color="#22c55e"
            />
            <ProgressBar
              label="Carbohydrates"
              current={totals.carbs}
              target={user?.dailyCarbsTarget || 220}
              color="#3b82f6"
            />
            <ProgressBar
              label="Fats"
              current={totals.fats}
              target={user?.dailyFatsTarget || 70}
              color="#eab308"
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header-row">
            <h2>Today&apos;s Meals ({meals.length})</h2>
            <span className="badge">
              <ShoppingCart size={14} /> {groceriesCount} pending groceries
            </span>
          </div>
          {loading ? (
            <p className="muted">Loading...</p>
          ) : meals.length === 0 ? (
            <div className="empty-state">
              <Utensils size={28} />
              <p>No meals logged for today yet.</p>
            </div>
          ) : (
            <div className="compact-list">
              {meals.map((meal) => (
                <div key={meal._id} className="compact-item">
                  <div>
                    <strong>{meal.name}</strong>
                    <span className="muted-sm">
                      {meal.category} &bull; {meal.foodType}
                    </span>
                  </div>
                  <div className="macro-pill">{meal.calories} kcal</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
