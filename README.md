# Workout Logger

A full-stack workout tracking app to log workouts, manage exercises, and monitor fitness progress.

## Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS v4, Zod
- **Backend:** FastAPI, PostgreSQL, SQLAlchemy (async), JWT auth
- **DevOps:** Docker Compose for local development

## Project structure

```
workout_app/
├── backend/          # FastAPI API
├── frontend/         # Next.js app
├── docker-compose.yml
├── Makefile
└── README.md
```

## Quick start

### Prerequisites

- Node.js 18+
- Python 3.11+
- Docker & Docker Compose (for database)

### 1. Start the database

```bash
make docker-up
```

This starts PostgreSQL, Redis, Mailhog, and the backend. Redis is used for rate limiting. View captured emails at http://localhost:8025.

### 2. Backend setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env` (optional; defaults work with Docker):

```env
DATABASE_URL=postgresql://workout_user:workout_password@localhost:5432/workout_db
SECRET_KEY=your-secret-key-change-in-production
# Email (Mailhog in dev - view at http://localhost:8025)
SMTP_HOST=localhost
SMTP_PORT=1025
APP_URL=http://localhost:3000
```

Run migrations (adds RPE/RIR/notes to sets):

```bash
# With Docker (run after make docker-up):
make migrate-docker

# Or locally:
cd backend && python -m alembic upgrade head
```

Seed the database:

```bash
make seed
```

Run the backend:

```bash
make dev-backend
```

API runs at http://localhost:8000

### 3. Frontend setup

```bash
cd frontend
npm install
```

Create `frontend/.env.local` (optional):

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Run the frontend:

```bash
make dev-frontend
```

App runs at http://localhost:3000

## Environment variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://workout_user:workout_password@localhost:5432/workout_db` | PostgreSQL connection string |
| `SECRET_KEY` | `your-secret-key-change-in-production` | JWT signing key |
| `SMTP_HOST` | `localhost` | SMTP host (Mailhog: `localhost` or `mailhog` in Docker) |
| `SMTP_PORT` | `1025` | SMTP port |
| `APP_URL` | `http://localhost:3000` | App URL for verification/reset links |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis URL for rate limiting (optional) |
| `DEBUG` | `false` | Enable debug mode |

### Frontend (`frontend/.env.local`)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend API base URL |
| `NEXT_PUBLIC_APP_URL` | `https://workoutlogger.app` | App URL (for SEO, sitemap) |

## Make commands

| Command | Description |
|---------|-------------|
| `make docker-up` | Start Postgres + backend (Docker) |
| `make docker-down` | Stop Docker services |
| `make dev-backend` | Run backend locally (uvicorn) |
| `make dev-frontend` | Run frontend (Next.js) |
| `make seed` | Seed database |
| `make seed-reset` | Reset DB + seed (drops all data) |
| `make reset-db` | Reset DB only (drop + recreate tables) |

## Tests

### Frontend unit tests (Vitest)

```bash
cd frontend && npm run test:run
```

### Frontend E2E tests (Playwright)

```bash
cd frontend && npm run test:e2e
```

## Features

- **Rest timer presets** – Save favorite rest durations (30s, 60s, 90s, etc.) and pick them quickly on the log page
- **RPE / RIR** – Rate perceived exertion (1–10) and reps in reserve per set
- **1RM calculator** – Estimated 1RM shown in progress (Epley formula)
- **Plate calculator** – Suggest plate combinations for a target weight (Log page → Sets header)
- **Workout notes** – Per-set notes (e.g. "felt easy", "form felt off")
- **Quick log** – Log a single set from the dashboard without opening a full workout
- **Streak tracking** – Consecutive workout days on the progress page
- **Superset / circuit** – Group exercises (A1, A2, etc.) and alternate sets
- **Charts** – Recharts bar/line charts for workouts, volume, and cardio over time
- **Body measurements** – Track weight, waist, chest, hip, etc. over time with charts
- **Shared exercise library** – Add common exercises from a shared catalog (Exercises page → “Add from shared library”)
- **Email verification** – Verification email on signup; resend from the banner when unverified
- **Password reset** – Forgot password flow; reset link sent via email (Mailhog in dev)
- **PR dates** – Progress page shows when each personal record was achieved
- **Workout templates** – Save workout structures and reuse them on the log page (API-backed)
- **Library management** – `python -m scripts.manage_library` to add/edit/delete shared exercises

## API docs

When the backend is running:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## License

MIT
