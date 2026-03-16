# Database Scripts

## Migrations (Alembic)

Use Alembic for schema changes instead of `create_all`.

```bash
cd backend

# Create a new migration (autogenerate from models)
.venv/bin/alembic revision --autogenerate -m "description"

# Apply migrations
.venv/bin/alembic upgrade head

# Rollback one migration
.venv/bin/alembic downgrade -1

# Show current revision
.venv/bin/alembic current
```

**Note:** Requires `psycopg2-binary` for sync DB access during migrations.

## Seed

Populates the database with sample users, exercises, and workouts.

**Prerequisites:** Postgres running (Docker or local), database tables created (via migrations or `create_all`).

### Commands

```bash
# From project root
make seed           # Seed (skips if data exists)
make seed-reset     # Drop all tables, recreate, then seed
make seed-docker    # Run seed inside Docker (after docker compose up)
make reset-db       # Drop + recreate empty tables only
```

### Direct Python

```bash
cd backend
.venv/bin/python -m scripts.seed         # Seed
.venv/bin/python -m scripts.seed --reset # Reset + seed
.venv/bin/python -m scripts.reset_db     # Reset only
```

### Seed Data

| User | Password | Data |
|------|----------|------|
| alice@example.com | password123 | 5 exercises, 5 workouts |
| bob@example.com | password123 | 4 exercises, 3 workouts |

### Docker

```bash
docker compose up -d                    # Start Postgres + backend
docker compose --profile seed run --rm seed  # Seed (reset + seed)
```

**If schema changed** (e.g. new User columns), rebuild first, then run seed inside the backend container to ensure the correct model is used:

```bash
docker compose build --no-cache backend
docker compose up -d backend
docker compose exec backend python -m scripts.seed --reset
```

## manage_library.py

Manage shared library exercises (add, list, update, delete).

```bash
cd backend
.venv/bin/python -m scripts.manage_library list [--search "Bench"]
.venv/bin/python -m scripts.manage_library add "Exercise Name" ["Description"]
.venv/bin/python -m scripts.manage_library update ID "New Name" ["New Description"]
.venv/bin/python -m scripts.manage_library delete ID
```

Requires `DATABASE_URL` in `.env` or environment.
