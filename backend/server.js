const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

dotenv.config();

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const localDevelopmentOrigin = /^http:\/\/localhost:\d+$/;
const vercelProductionOrigin = "https://full-stack-mealmode.vercel.app";
const vercelPreviewOrigin =
  /^https:\/\/full-stack-mealmode-[a-z0-9-]+-mealmode\.vercel\.app$/;

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin === vercelProductionOrigin ||
        vercelPreviewOrigin.test(origin) ||
        (process.env.NODE_ENV !== "production" &&
          localDevelopmentOrigin.test(origin))
      ) {
        callback(null, true);
        return;
      }

      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.status(isConnected ? 200 : 503).json({
    status: "ok",
    app: "MealMode API",
    database: isConnected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/meals", require("./routes/mealRoutes"));
app.use("/api/meal-plans", require("./routes/mealPlanRoutes"));
app.use("/api/recipes", require("./routes/recipeRoutes"));
app.use("/api/groceries", require("./routes/groceryRoutes"));
app.use("/api/nutrition", require("./routes/nutritionRoutes"));
app.use("/api/foods", require("./routes/foodRoutes"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const validateProductionConfig = () => {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter(
    (key) => !process.env[key]?.trim()
  );

  if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL?.trim()) {
    missing.push("CLIENT_URL");
  }

  if (
    process.env.JWT_SECRET?.trim() &&
    process.env.JWT_SECRET.trim().length < 32
  ) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
  }
};

const startServer = async () => {
  try {
    validateProductionConfig();
    await connectDB();
    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`MealMode API listening on port ${PORT}`);
    });

    const shutdown = () => {
      server.close(() => {
        mongoose.disconnect().finally(() => process.exit(0));
      });
    };

    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  } catch (error) {
    console.error(`MealMode API startup failed: ${error.message}`);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
