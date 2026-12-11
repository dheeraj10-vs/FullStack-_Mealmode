import { useState } from "react";
import { Menu } from "lucide-react";
import Sidebar from "../components/Sidebar";

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}
      <div className="main-wrapper">
        <header className="topbar">
          <button
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <span className="topbar-title">MealMode Fitness Nutrition</span>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
