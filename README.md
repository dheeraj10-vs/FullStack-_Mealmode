# MealMode — Fitness Meal Planner

MealMode is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) fitness meal planning and nutrition tracking application.

## Features

- **Authentication**: JWT-based registration, login, logout, and protected routes with bcryptjs password hashing.
- **Dashboard**: Daily calories, protein, carbs, fats, and progress bars against personal targets.
- **Meal Management**: Add, edit, delete, and filter meals (Vegetarian / Non-Vegetarian).
- **Build Your Own Meal**: Compose meals from MongoDB Indian foods, adjust gram quantities, see live macros, then save as a custom favorite, add to a weekly plan, or explicitly record it as eaten.
- **Smart Meal Suggestions**: Generate multiple varied food-and-saved-meal options for breakfast, lunch, workouts, dinner, high-protein, and low-calorie categories, ranked for remaining targets and recent meals.
- **Weekly Meal Planner**: Generate a varied Monday-to-Sunday Indian meal plan with six nutrition-scored meals per day. Planned meals are stored separately from consumed meal history.
- **Recipe Management**: Create, edit, delete, and favorite recipes.
- **Grocery List**: Add, edit, delete, and mark items as purchased.
- **Nutrition Tracker**: 7-day calorie chart and daily nutrition logging.
- **User Profile**: Manage personal metrics, fitness goals, food preferences, and macro targets.

## Project Structure

```
MealMode/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Setup & Installation

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/`:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
```

Start the backend server:

```bash
npm run dev
```

Seed the Indian foods used for search and recommendations into MongoDB (safe to rerun; existing nutrition and food details are preserved, while seeded records gain any missing meal-category tags):

```bash
npm run seed:foods
```

Food records used by the planner are stored in the `foods` collection and include meal types, ingredients, dietary category, region, protein source, and per-100g nutrition. Add more suitably tagged records if the planner reports that it cannot meet a meal slot without repeating foods.

The Meal Builder uses these protected APIs:

- `GET /api/foods/search` for category, region, dietary, and nutrition-filtered MongoDB foods.
- `POST /api/recipes/custom-meal` and `GET /api/recipes?kind=custom-meal` to save and reload custom meals. Favorite state uses the existing recipe favorite endpoint.
- `POST /api/meals/from-foods` to record a meal as consumed only after the user confirms.
- `POST /api/meal-plans` to add a meal to a selected weekly slot.
- `POST /api/meal-plans/suggestions` to generate profile-aware options. Suggestions are not stored as consumed meals.

Food-backed saves always reload food records and recalculate nutrition on the server; client-submitted macro totals are not trusted. Vegetarian checks inspect both labels and ingredient text. Allergies and disliked foods are applied to search, saving, and recommendations. Custom meals use the existing `recipes` collection with `recipeKind: "custom-meal"`; planned and consumed entries remain in `mealplans` and `meals`.

To try the two modules:

1. Start MongoDB, the backend, and the frontend as described above; sign in and open **Meal Builder** in the sidebar.
2. Select a meal category, search/filter foods, add several items, and change gram quantities. The combined nutrition and remaining daily targets update as you edit.
3. Use **Save as My Custom Meal**, **Add to Weekly Planner**, or **Add to Today’s Meals**. Only the last action records consumption. Refresh the page to confirm saved custom meals reload.
4. Open **Smart Suggestions**, generate options, then try **Show Another Option**, **Save to Favorites**, **Add to Weekly Planner**, **Replace This Meal**, or **Mark as Eaten**. Replacement asks before changing only the selected planned slot.
5. To exclude foods from search and suggestions, set allergies and disliked foods in **Profile**. The authenticated user’s current dietary preference is enforced by the backend.

Run backend behavior tests with `cd backend && npm test`; verify the frontend with `cd frontend && npm run build`.

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in `frontend/`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

### 3. Production Build

```bash
cd frontend
npm run build
```

## Production Deployment

MealMode uses two production services:

- **Vercel** builds and serves the React frontend.
- **Render** runs the existing Express backend as a long-lived Node.js service.

The Vercel serverless function model cannot reliably reach this Atlas cluster from the current project, so the backend is intentionally deployed separately. This preserves the existing database and application behavior.

Configure these Vercel project settings:

- Framework Preset: **Vite**
- Root Directory: repository root
- Install Command: `npm ci --prefix frontend`
- Build Command: `npm run build --prefix frontend`
- Output Directory: `frontend/dist`

Add `VITE_API_URL=https://<your-render-service>.onrender.com/api` in **Vercel → Project → Settings → Environment Variables** for Production.

Create the backend from `render.yaml` in **Render → Blueprints**. Add these environment variables in the Render service:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB Atlas connection string for the existing database |
| `JWT_SECRET` | Secret used to sign and verify authentication tokens |
| `CLIENT_URL` | Comma-separated frontend origins, for example `https://full-stack-mealmode.vercel.app` |
| `USDA_API_KEY` | Optional USDA API key; the application uses `DEMO_KEY` when absent |

After the Render service is healthy, set the Vercel `VITE_API_URL` value to its `/api` URL and redeploy the frontend. The frontend automatically uses `/api` only when `VITE_API_URL` is not configured.
