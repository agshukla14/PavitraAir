# PavitraAir – Breathe Pure. Live Better.

**AI-powered environmental intelligence, winter-smog navigation, and sustainable lifestyle planner in English, Hindi (`हिंदी`), and Gujarati (`ગુજરાતી`).**

[![CI](https://github.com/agshukla14/PavitraAir/actions/workflows/ci.yml/badge.svg)](https://github.com/agshukla14/PavitraAir/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

| Landing & Live Preview | Dashboard (English) | Dashboard (Hindi) | Dashboard (Gujarati) | Mobile Viewport |
| :---: | :---: | :---: | :---: | :---: |
| ![Landing page](docs/screenshots/landing.webp) | ![Dashboard English](docs/screenshots/dashboard-en.webp) | ![Dashboard Hindi](docs/screenshots/dashboard-hi.webp) | ![Dashboard Gujarati](docs/screenshots/dashboard-gu.webp) | ![Dashboard Mobile](docs/screenshots/dashboard-mobile.webp) |

---

## 1. Overview

**PavitraAir** is a full-stack, trilingual (`en`, `hi`, `gu`) environmental advisor that turns real-time air quality and weather telemetry into actionable daily guidance tailored to each household's location, commute, indoor setup, and vulnerability profile. When Google Gemini is configured on the server, natural-language advice adapts dynamically to user intent and context; when AI quota is exhausted or unconfigured, deterministic rule-based engines maintain transparent, structured fallback guidance labeled by response source.

---

## 2. Problem Statement

Urban winter radiation inversions collapse atmospheric mixing heights and trap $\text{PM}_{2.5}$ and $\text{PM}_{10}$ close to breathing level across morning (`06:00–10:00`) and evening (`18:00–22:00`) peaks. Standard AQI dashboards show raw index numbers without translating pollutant dynamics into household-specific answers—such as whether outdoor exercise is safe for a given sensitivity group, when to close windows or run a purifier, or which commute shifts cut inhaled dose and emissions. PavitraAir bridges raw telemetry and day-to-day preventive action.

---

## 3. Key Features

1. **Real-Time AQI & Weather Intelligence** — Live US EPA AQI and Indian CPCB NAQI alongside Open-Meteo weather readings, diurnal inversion windows, CAQM GRAP Stages I–IV advisories, and a **Smog Day Demo** simulation mode.
2. **Authentication & Personalized Onboarding** — Email/password registration and login using short-lived in-memory JWT access tokens, `HttpOnly` refresh cookies, and sliding-window authentication rate limiting.
3. **Household Vulnerability Profiling** — Tracks saved locations, occupation, commute mode/distance/timing, exercise frequency, purifier availability, and sensitive household demographics (children, elderly, respiratory conditions).
4. **Gemini-Powered Environmental Advisor Chatbot** — Context-aware, multilingual (`en`, `hi`, `gu`) Q&A across outdoor activity, indoor air & purifiers, vulnerable household protection, transportation, AQI/pollutant explanations, daily routines, sustainability, and general environmental queries, paired with an intent-aware deterministic fallback and clear source badges (`AI` vs. `Rule-based fallback`).
5. **Personalized Recommendations** — Ranked action guidance combining real-time city telemetry with user lifestyle and household context.
6. **Daily Action Planner** — Time-blocked daily schedules aligned with morning/midday/evening pollution dispersion windows.
7. **Indoor Air Quality Optimizer** — Room-aware Indoor Air Coach with ventilation timing and Clean Air Delivery Rate (CADR) purifier sizing.
8. **Environmental Impact Calculator** — Tracks avoided emissions from commute and lifestyle shifts using IPCC and CEA India grid emission factors.
9. **What-If Sustainability Simulator** — Interactive modeling of household and mobility emission reductions before committing changes.
10. **Community Challenges & Leaderboard** — Startup-seeded curated clean-air challenges and a privacy-preserving leaderboard.

---

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, `httpx`, `google-genai` |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React |
| **Database** | SQLite (local development default under `backend/data/`) / PostgreSQL 15 (Docker & production) |
| **Quality & Security** | Ruff, Mypy, Bandit, `pip-audit`, Pytest, ESLint, Vitest, Axe, Playwright, Lighthouse CI |

---

## 5. System Architecture

```mermaid
flowchart LR
  UI["React 18 + Vite PWA (EN / HI / GU)"] -->|REST API + In-Memory JWT + HttpOnly Cookie| API["FastAPI Backend (/api)"]
  API -->|Primary Path| Gemini["Google Gemini (Server-Side Key + Timeout Guard)"]
  API -->|Timeout / Quota / No Key| Rules["Deterministic Intent, CPCB, Indoor & Planner Engines"]
  API --> DB["SQLite / PostgreSQL (Alembic Migrations)"]
  API --> OpenMeteo["Open-Meteo Air Quality & Weather APIs"]
```

- **Development routing**: Leaving `VITE_API_BASE_URL` empty routes browser `/api/*` requests through the Vite dev server proxy (`frontend/vite.config.ts`) to `http://127.0.0.1:8000`.
- **Containerized / reverse-proxy routing**: `frontend/Dockerfile` serves the static Vite build via Nginx and proxies `/api/` to `http://backend:8000/api/`, enabling same-origin cookies without CORS preflight overhead.

---

## 6. Prerequisites

- **Python**: 3.11+
- **Node.js & npm**: Node 20+ and npm 10+ (for frontend build and tests)
- **Docker & Docker Compose** (optional, for containerized full-stack setup)
- **Google Gemini API key** (optional; enables live Gemini responses—without it, PavitraAir automatically uses its deterministic rule-based fallback engines)

---

## 7. Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install -r requirements-dev.txt   # Optional: lint, type-check, security & test tools
cp .env.example .env             # Windows PowerShell: Copy-Item .env.example .env
```

In `backend/.env`, switch `DATABASE_URL` to SQLite if you are not running local PostgreSQL:

```env
DATABASE_URL="sqlite:///data/pavitraair.db"
```

---

## 8. Frontend Setup

```bash
cd frontend
npm ci
cp .env.example .env             # Windows PowerShell: Copy-Item .env.example .env
```

Review `frontend/.env` (`VITE_API_BASE_URL=""` for local Vite proxy development). Build a production bundle at any time with:

```bash
npm run build
```

---

## 9. Environment Variable Configuration

### Backend (`backend/.env`)

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `ENVIRONMENT` | `development` | `development`, `testing`, or `production`. Production enforces strict secret and debug checks. |
| `DEBUG` | `True` | Enables verbose error details and `INFO` logs. Must be `False` in `production`. |
| `API_V1_STR` | `/api` | Mount prefix for all REST routers. |
| `BACKEND_CORS_ORIGINS` | `["http://localhost:5173", ...]` | JSON list or comma-separated allowed CORS origins (wildcard `*` is ignored when credentials are enabled). |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/pavitraair` | PostgreSQL DSN for production, or `sqlite:///data/pavitraair.db` for local development. |
| `SECRET_KEY` | *(required in prod)* | HMAC-SHA256 JWT signing key (`>=32` characters required in production; generate with `openssl rand -hex 32`). |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Short-lived in-memory access token lifetime. |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm. |
| `AI_RATE_LIMIT_PER_MINUTE` | `20` | Sliding-window limit per user/IP on AI endpoints. |
| `AUTH_RATE_LIMIT_PER_MINUTE` | `10` | Sliding-window limit on login and registration endpoints. |
| `GEMINI_API_KEY` | `""` | Server-side Google Gemini API key. Never store this in `frontend/.env` or `VITE_*`. |
| `GEMINI_MODEL` | `gemini-3.6-flash` | Primary Gemini model name. |
| `GEMINI_FALLBACK_MODELS` | `["gemini-3.5-flash", "gemini-3.6-pro"]` | Fallback Gemini models attempted before deterministic fallback. |
| `AI_REQUEST_TIMEOUT_SECONDS` | `15.0` | Timeout per Gemini invocation before falling back gracefully. |
| `MAX_RECOMMENDATIONS_COUNT` | `5` | Maximum personalized recommendations returned per request. |

### Frontend (`frontend/.env`) & `VITE_API_BASE_URL`

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `""` | Base API origin prepended before `/api/...` paths in `frontend/src/api/client.ts`. |
| `VITE_APP_TITLE` | `PavitraAir` | Application title metadata. |
| `VITE_APP_VERSION` | `1.0.0` | Frontend version metadata. |

**How to configure `VITE_API_BASE_URL`:**

- **Local Development (recommended)**: Leave `VITE_API_BASE_URL=""`. Vite (`frontend/vite.config.ts`) proxies `/api` directly to `http://127.0.0.1:8000` with `changeOrigin: true`, keeping auth cookies same-origin.
- **Same-Origin Production (Nginx / Docker Compose)**: Leave `VITE_API_BASE_URL=""` when Nginx serves static `dist/` assets at `/` and proxies `/api/` to the FastAPI backend.
- **Cross-Origin Deployment (separate frontend & backend hosts)**: Set `VITE_API_BASE_URL="https://api.example.com"` at frontend build time (without a trailing slash), and include the frontend origin (`https://app.example.com`) in `BACKEND_CORS_ORIGINS` on the backend. Because browser `fetch` calls use `credentials: 'include'`, `BACKEND_CORS_ORIGINS` must list explicit origins rather than `*`.

---

## 10. Database Migrations

Schema changes are managed via **Alembic** in `backend/alembic/versions/` (`13` migration revisions).

```bash
cd backend

# Apply all migrations up to head
alembic upgrade head

# Check current active revision
alembic current

# Create a new migration after model edits
alembic revision --autogenerate -m "describe_schema_change"
```

Note: The FastAPI startup lifespan also runs `Base.metadata.create_all` and seeds curated community challenges if needed, while `alembic upgrade head` remains the canonical workflow for tracking and upgrading production schemas.

---

## 11. Running Locally

### Option 1: Docker Compose

```bash
git clone https://github.com/agshukla14/PavitraAir.git
cd PavitraAir
export SECRET_KEY=$(openssl rand -hex 32)   # Required (>=32 chars); optional: export GEMINI_API_KEY=...
docker compose up --build
```

- Frontend (Nginx): `http://localhost`
- Backend OpenAPI Docs: `http://localhost:8000/api/docs`

### Option 2: Manual Local Development (Two Terminals)

```bash
# Terminal 1 — Backend
cd backend
source .venv/bin/activate        # Windows: .\.venv\Scripts\Activate.ps1
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open `http://localhost:5173`. Convenience helper scripts are also available: `./scripts/dev.sh` (Linux/macOS) or `.\scripts\dev.ps1` (Windows).

---

## 12. Testing & Quality Gates

### Backend Checks

```bash
cd backend
ruff check app tests
ruff format --check app tests
mypy app
bandit -r app -ll
pip-audit
pytest --cov=app --cov-fail-under=90 -q
```

*(On Windows PowerShell without venv activation, prefix commands with `.\.venv\Scripts\`.)*

### Frontend & Repository Checks

```bash
cd frontend
npm run lint
npx tsc --noEmit
npx vitest run --coverage
npm run build
npx playwright test              # Optional E2E suite (requires Playwright browsers)
```

From the repository root:

```bash
node scripts/check-bundle.mjs
python scripts/check-file-sizes.py
python scripts/check-links.py    # Requires a Git working tree (uses git ls-files)
```

---

## 13. API Documentation

When the backend is running, interactive specifications are served at:

- **Swagger UI**: `http://localhost:8000/api/docs`
- **ReDoc**: `http://localhost:8000/api/redoc`
- **OpenAPI JSON**: `http://localhost:8000/api/openapi.json`

All endpoints are mounted under `API_V1_STR` (`/api`) across `backend/app/routers/`:

| Router Module | Responsibility |
| :--- | :--- |
| `health.py` | Service and readiness check (`/api/health`) |
| `auth.py` | Registration, login, token refresh cookie, logout |
| `users.py` | User profile, onboarding preferences, lifestyle & vulnerability settings |
| `locations.py` | Saved cities, coordinate lookup, location switching |
| `air_quality.py` | Live AQI telemetry, pollutants, CAQM GRAP & diurnal smog context |
| `weather.py` | Current meteorological conditions and forecast |
| `recommendations.py` | Personalized recommendations and Environmental Advisor chat endpoint |
| `planner.py` | Daily Action Planner generation and management |
| `indoor.py` | Indoor Air Coach guidance and purifier CADR calculations |
| `impact.py` | Environmental Impact Calculator & activity emission logging |
| `simulator.py` | What-If Sustainability Simulator projections |
| `community.py` | Community challenges and privacy-preserving leaderboard |

---

## 14. Deployment Instructions

1. **Provision PostgreSQL** (PostgreSQL 15+) and set `DATABASE_URL` to your PostgreSQL connection string.
2. **Set production backend environment variables**:
   - `ENVIRONMENT=production`
   - `DEBUG=False`
   - `SECRET_KEY` set to a cryptographically random value of at least 32 characters (`openssl rand -hex 32`)
   - `GEMINI_API_KEY` stored only in server secrets / environment (optional; deterministic fallback engages if unset)
   - `BACKEND_CORS_ORIGINS` set to your exact deployed frontend origin(s)
3. **Run database migrations** before booting traffic: `alembic upgrade head`.
4. **Serve the FastAPI backend** via `uvicorn app.main:app --host 0.0.0.0 --port 8000` (or process manager / container).
5. **Build and serve the frontend**:
   - With same-origin Nginx reverse proxy (like `docker-compose.yml`): build with `VITE_API_BASE_URL=""` and proxy `/api/` to the backend service.
   - On separate static hosting (Vercel, Netlify, S3/CloudFront): build with `VITE_API_BASE_URL="https://your-backend-domain"` and ensure TLS (`HTTPS`) so secure cookies and HSTS headers operate cleanly.

---

## 15. Project Structure

```text
PavitraAir/
├── .github/                  # CI workflows, Dependabot config, PR & issue templates
├── backend/
│   ├── alembic/              # Alembic configuration and 13 database migrations
│   ├── app/
│   │   ├── core/             # Config, DB session, HTTP client, security/JWT, rate limiting
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── prompts/          # Modular Gemini system & advisor prompts
│   │   ├── routers/          # 12 FastAPI API routers mounted under /api
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── services/         # AI/Gemini, air quality, weather, chat, indoor, planner, impact
│   ├── tests/                # Unit, API, property, and performance test suites
│   ├── .env.example
│   ├── Dockerfile
│   ├── pyproject.toml        # Ruff, Mypy, Bandit, Pytest configuration
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── src/
│   │   ├── api/              # Typed API client using VITE_API_BASE_URL
│   │   ├── components/       # Shared accessible UI primitives
│   │   ├── features/         # Auth, onboarding, dashboard, chat, planner, indoor, impact, community
│   │   ├── i18n/             # English, Hindi, and Gujarati translations
│   │   └── __tests__/        # Vitest component & integration tests
│   ├── .env.example
│   ├── Dockerfile            # Multi-stage Vite build + Nginx reverse proxy
│   ├── package.json
│   └── vite.config.ts
├── docs/                     # Architecture, ADRs, methodology, i18n, quality, screenshots
├── scripts/                  # Dev launchers, DB reset, bundle, file-size & link checks
├── docker-compose.yml
├── Makefile
└── README.md
```

---

## 16. Security Considerations

- **Server-Side AI Secrets**: `GEMINI_API_KEY` is read exclusively in the FastAPI backend (`backend/app/core/config.py`) and is never bundled into frontend code or `VITE_*` variables.
- **Zero LocalStorage Persistence**: Access tokens stay in memory only and rotate via an **HttpOnly Refresh Cookie** (`docs/adr/0001-cookie-refresh-auth.md`).
- **Production Guardrails**: Startup validation rejects weak/default `SECRET_KEY` values (`<32` chars) and `DEBUG=True` when `ENVIRONMENT=production`.
- **Transport & Browser Hardening**: Security middleware sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, `Permissions-Policy`, and `Strict-Transport-Security` (when `DEBUG=False`), plus request body size limits and sliding-window rate limits on auth and AI endpoints.
- **No Tracked Databases or `.env` Files**: `.gitignore` excludes all `.env*` secrets (except `!.env.example`), local SQLite databases (`*.db`, `backend/data/`), virtual environments, and build outputs.

---

## Documentation

- [Architecture](docs/ARCHITECTURE.md) & [ADRs](docs/adr/0001-cookie-refresh-auth.md)
- [Methodology & Emission Factors](docs/METHODOLOGY.md)
- [Problem Alignment](docs/PROBLEM_ALIGNMENT.md) & [I18N / CAQM GRAP](docs/I18N.md)
- [Security & Responsible AI](docs/SECURITY_AND_RESPONSIBLE_AI.md) & [Security Policy](SECURITY.md)
- [Quality Verification](docs/QUALITY.md) & [Accessibility (WCAG 2.1 AA)](docs/ACCESSIBILITY.md)
- [Demo Walkthrough](docs/DEMO_SCRIPT.md), [Troubleshooting](docs/TROUBLESHOOTING.md), & [Contributing](CONTRIBUTING.md)

## Limitations & Data Sources

- PavitraAir provides preventive environmental lifestyle guidance, **not** clinical or medical diagnosis.
- Atmospheric data: **Open-Meteo Air Quality & Weather APIs** ([CC BY 4.0](https://open-meteo.com/en/terms)).
- Air-quality & regulatory references: **Indian CPCB NAQI**, **CAQM GRAP Orders (Act 29 of 2021)**, **US EPA AQI**, **CEA India / IPCC / BEE**, and **Google Gemini**.

## License

Licensed under the [MIT License](LICENSE).
