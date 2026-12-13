# Troubleshooting Login, Database & Local Setup

Diagnostics for common authentication, database migration, and Docker setup issues.

---

## 1. Common Authentication & HTTP Status Codes

- **`401 Unauthorized` (`Invalid email or password.`)**: Verify credentials match a registered user. When using the seeded development database (`python scripts/reset_dev_db.py`), the demo account is `aarav.sharma@example.com` with password `SecurePassword123!`.
- **`422 Unprocessable Entity`**: Invalid email format or password under 8 characters.
- **`429 Too Many Requests`**: Triggered after exceeding `AUTH_RATE_LIMIT_PER_MINUTE` (default 10 login/registration requests per minute per IP or email) or `AI_RATE_LIMIT_PER_MINUTE` (default 20). Wait for the `Retry-After` window (60 seconds).
- **`500 Internal Server Error`**: Usually caused by pending database migrations or schema drift. Reset the local dev DB cleanly with `python scripts/reset_dev_db.py`.
- **Network Error / Failed to Fetch**: Ensure the FastAPI backend is listening on `http://127.0.0.1:8000` (`./scripts/dev.sh`, `.\scripts\dev.ps1`, or `make dev`).

---

## 2. Database Reset & Migrations

If a local SQLite database has schema drift or stale credentials:

```bash
# Backs up backend/data/pavitraair.db, runs `alembic upgrade head`, and seeds a demo account
python scripts/reset_dev_db.py
```

- Pass `--no-seed` to initialize tables without seeding the demo user.
- The local SQLite database defaults to `backend/data/pavitraair.db`.
- Automated `pytest` runs use in-memory SQLite (`sqlite:///:memory:`) and never alter local dev data.

---

## 3. Docker Compose `SECRET_KEY` Error

`docker-compose.yml` requires `SECRET_KEY` to be set (do not hardcode a secret in Compose files):

```bash
# Generate a random 32+ byte secret and export or store in .env
export SECRET_KEY=$(openssl rand -hex 32)
docker compose config
docker compose up --build
```

In `production` mode (`ENVIRONMENT=production`), backend startup rejects `DEBUG=True` or any `SECRET_KEY` shorter than 32 characters.

---

## 4. Terminal API Diagnostics

```bash
# Verify API and database connectivity
curl -X GET http://127.0.0.1:8000/api/health

# Test login endpoint directly
curl -X POST http://127.0.0.1:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "aarav.sharma@example.com", "password": "SecurePassword123!"}'
```
