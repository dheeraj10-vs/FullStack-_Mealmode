import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Meals from "./pages/Meals";
import MealBuilder from "./pages/MealBuilder";
import WeeklyPlanner from "./pages/WeeklyPlanner";
import Recipes from "./pages/Recipes";
import GroceryList from "./pages/GroceryList";
import NutritionTracker from "./pages/NutritionTracker";
import Profile from "./pages/Profile";

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/meals" element={<Meals />} />
                    <Route path="/meal-builder" element={<MealBuilder />} />
                    <Route path="/planner" element={<WeeklyPlanner />} />
                    <Route path="/recipes" element={<Recipes />} />
                    <Route path="/groceries" element={<GroceryList />} />
                    <Route path="/nutrition" element={<NutritionTracker />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
