import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

const api = axios.create({
  baseURL:
    configuredApiUrl ||
    (import.meta.env.DEV ? "http://localhost:5000/api" : "/api"),
});

api.interceptors.request.use((config) => {
  const stored = localStorage.getItem("mealmode_user");
  if (stored) {
    const user = JSON.parse(stored);
    if (user?.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
  }
  return config;
});

export default api;
