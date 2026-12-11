import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const productionApiUrl = "https://fullstack-mealmode.onrender.com/api";
const normalizeApiUrl = (url) => {
  if (!url) return "";
  return url.replace(/\/+$/, "");
};

const api = axios.create({
  baseURL:
    normalizeApiUrl(configuredApiUrl) ||
    (import.meta.env.DEV ? "http://localhost:5000/api" : productionApiUrl),
});

api.interceptors.request.use((config) => {
  const stored = localStorage.getItem("mealmode_user");
  if (stored) {
    try {
      const user = JSON.parse(stored);
      if (user?.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
      }
    } catch {
      localStorage.removeItem("mealmode_user");
    }
  }
  return config;
});

export default api;
