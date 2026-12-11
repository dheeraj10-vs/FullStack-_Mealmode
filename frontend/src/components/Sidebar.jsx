import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Utensils,
  CalendarDays,
  BookOpen,
  ShoppingCart,
  BarChart3,
  User,
  LogOut,
  Dumbbell,
  X,
  Sparkles,
} from "lucide-react";
import useAuth from "../hooks/useAuth";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/meals", label: "Meals", icon: Utensils },
  { to: "/meal-builder", label: "Meal Builder", icon: Sparkles },
  { to: "/planner", label: "Weekly Planner", icon: CalendarDays },
  { to: "/recipes", label: "Recipes", icon: BookOpen },
  { to: "/groceries", label: "Grocery List", icon: ShoppingCart },
  { to: "/nutrition", label: "Nutrition Tracker", icon: BarChart3 },
  { to: "/profile", label: "Profile", icon: User },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`}>
      <div className="sidebar-brand">
        <div className="brand-left">
          <Dumbbell size={24} className="brand-icon" />
          <span>MealMode</span>
        </div>
        <button className="icon-btn mobile-only" onClick={onClose} aria-label="Close menu">
          <X size={20} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            onClick={onClose}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-badge">
          <div className="user-avatar">{user?.name?.charAt(0).toUpperCase() || "U"}</div>
          <div className="user-meta">
            <div className="user-name">{user?.name}</div>
            <div className="user-goal">{user?.fitnessGoal}</div>
          </div>
        </div>
        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
