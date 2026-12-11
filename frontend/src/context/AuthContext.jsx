import { createContext, useState } from "react";
import api from "../services/api";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("mealmode_user");
    return saved ? JSON.parse(saved) : null;
  });

  const saveUser = (userData) => {
    setUser(userData);
    localStorage.setItem("mealmode_user", JSON.stringify(userData));
  };

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    saveUser(data);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    saveUser(data);
    return data;
  };

  const updateProfile = async (payload) => {
    const { data } = await api.put("/auth/profile", payload);
    saveUser(data);
    return data;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("mealmode_user");
  };

  return (
    <AuthContext.Provider
      value={{ user, login, register, updateProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};
