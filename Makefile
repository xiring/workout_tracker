.PHONY: help dev-backend dev-frontend docker-up docker-down seed seed-reset reset-db seed-docker migrate-docker docker-build

help:
	@echo "Workout Logger - Available commands:"
	@echo "  make docker-up      - Start Postgres + backend (Docker)"
	@echo "  make docker-down    - Stop Docker services"
	@echo "  make dev-backend    - Run backend locally (uvicorn)"
	@echo "  make dev-frontend   - Run frontend (Next.js)"
	@echo "  make seed           - Seed database (local venv)"
	@echo "  make seed-reset     - Reset DB + seed (drops all data)"
	@echo "  make seed-docker    - Seed via Docker (use after docker-up)"
	@echo "  make seed-docker-reset - Reset+seed inside backend (use when schema changed)"
	@echo "  make migrate-docker - Run DB migrations inside backend container"
	@echo "  make reset-db       - Reset DB only (drop + recreate empty tables)"

docker-up:
	docker compose up -d

docker-down:
	docker compose down

dev-backend:
	cd backend && .venv/bin/uvicorn app.main:app --reload

dev-frontend:
	cd frontend && npm run dev

seed:
	cd backend && .venv/bin/python -m scripts.seed

seed-reset:
	cd backend && .venv/bin/python -m scripts.seed --reset

reset-db:
	cd backend && .venv/bin/python -m scripts.reset_db

seed-docker:
	docker compose --profile seed run --rm seed

# Run seed inside backend container (use when schema changed - avoids cached image)
seed-docker-reset:
	docker compose exec backend python -m scripts.seed --reset

# Run migrations inside backend container (use after docker-up)
# Rebuild first if you get "No module named alembic": make docker-build
migrate-docker:
	docker compose exec backend python -m alembic upgrade head

# Rebuild backend image (e.g. after adding dependencies)
docker-build:
	docker compose build backend
