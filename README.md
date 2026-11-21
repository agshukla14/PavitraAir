# PavitraAir — Breathe Pure. Live Better.

> **Production-Grade Clean-Air Intelligence & Environmental Impact Platform**  
> Powered by Real-Time Atmospheric Telemetry, Google Gemini GenAI, and Deterministic Climate Science. Engineered for PromptWars Challenge 6.

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3+-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5+-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4+-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-8E75B2?logo=google-gemini&logoColor=white)](https://ai.google.dev)
[![Open-Meteo](https://img.shields.io/badge/Open--Meteo-CC_BY_4.0-FFA500)](https://open-meteo.com)
[![WCAG 2.1 AA](https://img.shields.io/badge/Accessibility-WCAG_2.1_AA-005A9C)](https://www.w3.org/WAI/standards-guidelines/wcag/)

---

## 1. Executive Summary & Problem Statement Alignment

**PromptWars Challenge 6: Navigating Severe Urban Winter Smog & Lifestyle Air Quality**

Urban populations across the Indo-Gangetic Plain and global metropolitan regions face recurring atmospheric crises: severe thermal inversions, stagnant planetary boundary layers, seasonal stubble burning, and dense vehicular emissions that drive PM2.5 levels to hazardous concentrations (>300 µg/m³).

Standard AQI apps merely display static, frightening numbers without actionable agency. **PavitraAir** transforms complex atmospheric chemistry into hyper-personalized, daily lifestyle interventions:

1. **Severe Winter Smog Navigation**: Real-time atmospheric forecasting (US EPA AQI, PM2.5, PM10, CO, NO2, SO2, Ozone, boundary-layer wind vectors) with explicit scientific attribution and distinction from national CPCB standards.
2. **Low-Emission Daily Routines (`Daily Action Planner`)**: Time-slotted morning, afternoon, and evening checklists aligning commute modes, outdoor ventilation, and errands with diurnal smog dips.
3. **Indoor Air Quality Hacks (`Indoor Air Coach`)**: Room-by-room physical interventions (kitchen fume ventilation, sleep sanctuary pre-purification, wet microfiber mopping to stop resuspension) with honest no-sensor modeled guidance disclosures.
4. **Tailored Sustainable Alternatives (`Personalized Recommendations` & `What-If Simulator`)**: Mode shifts and remote-work adjustments tailored to the user's specific commute distance, household vulnerability, and vehicle type.
5. **Direct Impact Transparency (`Impact Tracker` & `Community Challenges`)**: Verified carbon accounting using empirical IPCC and CEA emission factors, translating individual micro-actions into collective community tons of CO₂e abated and tree seedling equivalencies.

---

## 2. System Architecture

```
                                  +---------------------------------------+
                                  |         CLIENT INTERFACE (Vite)       |
                                  |   React 18 + TypeScript + Tailwind    |
                                  |  Lazy-Loaded Code-Split Module Chunks |
                                  +-------------------+-------------------+
                                                      |
                                     HTTPS / JSON API | Authorization: Bearer <JWT>
                                                      v
+---------------------------------------------------------------------------------------------------+
|                               FASTAPI ASYNC APPLICATION BACKEND                                   |
|                                                                                                   |
|  [Security & Hardening Layer]                                                                     |
|    * Strict CORS Whitelist (No Wildcards with Credentials)                                        |
|    * Security Headers (X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy)     |
|    * Sliding-Window In-Memory Rate Limiting (60 req/min on AI Routes with 429 Retry-After)        |
|    * Pydantic v2 Bounds Validation (String lengths, coordinate boundaries, positive floats)       |
|                                                                                                   |
|  [API Routers]                                                                                    |
|    * /api/auth             * /api/users             * /api/recommendations  * /api/planner        |
|    * /api/indoor           * /api/impact            * /api/simulator        * /api/community      |
|                                                                                                   |
|  [Intelligence Engines]                                                                           |
|    * GeminiProvider (Google GenAI SDK gemini-2.5-flash) with Structured JSON Output Schema         |
|    * Deterministic Rule-Based Fallback Engine (Zero Hallucination / Zero Fabrication Guarantee)   |
|    * RecommendationContext (Unified Location Resolution + Ambient Open-Meteo Telemetry)          |
|    * ActionPlanEngine (Diurnal AQI Curve & Commute-Window Optimization)                           |
|    * IndoorEngine (Cross-Ventilation Windowing & Room-by-Room Source Control)                     |
|    * ImpactEngine & SimulatorEngine (Documented IPCC & CEA Emission Factor Matrix)                |
|    * CommunityEngine (Auto-Seeding, Collective Carbon Math & Callsign Anonymization)              |
+------------------------------------+--------------------------------------+-----------------------+
                                     |                                      |
                   Async HTTP Client | (httpx, 8s Timeout)                  | SQLAlchemy 2.0 ORM
                                     v                                      v
         +---------------------------------------+      +--------------------------------------+
         |        EXTERNAL TELEMETRY & AI        |      |         PERSISTENCE LAYER            |
         |  * Open-Meteo Air Quality API (CC BY) |      |  * PostgreSQL (Production Deployment)|
         |  * Open-Meteo Weather Forecast API    |      |  * SQLite (Local Zero-Config Dev)    |
         |  * Open-Meteo Geocoding Engine        |      |  * Alembic Automated Safe Migrations |
         |  * Google Gemini API (gemini-2.5-flash|      +--------------------------------------+
         +---------------------------------------+
```

---

## 3. Comprehensive Feature Breakdown (Phases 1–10)

### Phase 1 & 2: Real-Time Air Quality & Weather Telemetry
- Real-time atmospheric ingestion from Open-Meteo across global coordinates and Indian cities.
- In-memory TTL caching (5 minutes for AQI and weather, 15 minutes for geocoding).
- Strict US EPA standard labeling with clear educational disclaimers distinguishing US AQI breakpoints from the Indian National CPCB AQI.
- Open-Meteo data attribution with CC BY 4.0 licensing compliance.

### Phase 3: Personalized User Demographics & Lifestyle Profiling
- Secure user registration and login with bcrypt hashing (12 rounds) and HS256 JWT tokens.
- 5-step onboarding wizard gathering household age demographics (children under 12, seniors over 60), commute method and distance, work environment, air purifier ownership, and vulnerability concerns.
- User profile isolation ensuring users only access their own records.

### Phase 4: GenAI Recommendation Engine & Conversational Assistant
- Dual-engine architecture: Google Gemini (`gemini-2.5-flash`) as primary intelligence, backed by a deterministic rule-based fallback engine that activates on network failure or rate limits.
- Context-aware recommendations explaining Priority, Difficulty, Why It Matters, and Household Personalization.
- Conversational chat assistant answering arbitrary natural-language questions with live location resolution, multi-turn history continuity, and markdown rendering.

### Phase 5: Daily Action Planner
- Diurnal smog curve analysis dividing the day into Morning, Afternoon, and Evening slots.
- Checklists highlighting safe outdoor exercise windows, commute exposure defenses, and evening home air sanctuary prep.
- User checklist persistence with completion progress bars and auto-generation on day transition.

### Phase 6: Indoor Air Quality Optimizer
- Real-time ventilation advisory: "Keep Sealed", "Brief Midday Cross-Ventilation", or "Recirculation Mode" derived from ambient outdoor PM2.5 and wind dispersion.
- Room-by-room intervention checklists for Kitchen (cooking fume mitigation), Bedroom (sleep sanctuary), Living Area (dust control), and Cleaning (wet mopping over dry sweeping).
- Transparent safety disclosure clarifying that recommendations are modeled behavioral guidance, not physical indoor hardware readings.

### Phase 7: Environmental Impact Calculator
- Transparent modal shift calculator based on peer-reviewed IPCC and Central Electricity Authority (CEA) parameters.
- User baseline commute footprint calculation and comparative breakdown against public transit, EV, carpool, and active mobility.
- Sustainability action logger with automatic $\text{CO}_2\text{e}$ abatement computation and tree seedling growth equivalency ($\approx 21.77\text{ kg CO}_2\text{e}$ per seedling grown for 10 years).

### Phase 8: What-If Commute Simulator
- Dynamic interactive scenario simulator allowing users to adjust baseline vs. target commute modes, one-way distances, working days, and WFH remote days.
- Instant mathematical projection of weekly, monthly, and annual carbon savings, direct financial transit costs (INR), and particulate smog exposure reduction percentages.
- Built-in presets for quick evaluation: "Hybrid Hero", "Metro Transition", "Electric Commuter", "Active Short Trips".

### Phase 9: Community Challenges & Social Impact
- 8 curated clean-air challenges across 4 categories: `transport`, `indoor_air`, `household`, and `emission_reduction`.
- Automatic database seeding with UTC `start_date` and `end_date` bounds and transactional rollback safety.
- Aggregated collective impact KPI bar: Total Community Members, Active Enrollments, Completed Milestones, and Cumulative $\text{CO}_2\text{e}$ Abatement.
- Privacy-Safe Community Leaderboard: Strict anonymization transforming full names into public callsigns (e.g. `"Aarav S."`, `"Ayush M."`, or `"EcoMember #ID"`) with zero public leakage of emails, GPS coordinates, or household profiles.

### Phase 10: Production Hardening, Performance & WCAG 2.1 AA Accessibility
- **Security**: Security headers middleware (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `X-XSS-Protection`), CORS whitelist, Pydantic field bounds, and sliding-window in-memory rate limiting (60 req/min with HTTP 429).
- **Efficiency**: Vite code-splitting with `React.lazy` and `Suspense`, dropping initial main bundle size from **892 kB** to **161 kB** (gzip: 37 kB).
- **Accessibility**: Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), `aria-live="polite"` live regions, `role="log"` chat stream, complete keyboard navigation, and WCAG AA contrast compliance.

---

## 4. Database Schema Overview

```
+-----------------------------------------------------------------------------------------------------------------------------+
|                                                      DATABASE ENTITIES                                                      |
+-----------------------------------------------------------------------------------------------------------------------------+
|  USERS                      USER_PROFILES                 HOUSEHOLD_MEMBERS             LIFESTYLE_PREFERENCES               |
|  * id (PK)                  * id (PK)                     * id (PK)                     * id (PK)                           |
|  * full_name                * user_id (FK, Unique)        * user_id (FK, Unique)        * user_id (FK, Unique)              |
|  * email (Unique)           * age_group, city, state      * children_count (<12)        * occupation, transport_method      |
|  * password_hash            * latitude, longitude         * teenagers_count (12-17)     * commute_distance, commute_time    |
|  * is_active, created_at    * household_size              * adults_count (18-60)        * outdoor_time, exercise_frequency  |
|                             * onboarding_completed        * elderly_count (>60)         * has_air_purifier, concerns        |
+-----------------------------+-----------------------------+-----------------------------+-----------------------------------+
|  DAILY_ACTION_PLANS         INDOOR_GUIDANCE_PLANS         SUSTAINABILITY_ACTION_LOGS    COMMUNITY_CHALLENGES                |
|  * id (PK)                  * id (PK)                     * id (PK)                     * id (PK)                           |
|  * user_id (FK)             * user_id (FK)                * user_id (FK)                * slug (Unique), title, category    |
|  * plan_date, location_name * plan_date, location_name    * action_type, title          * target_value, unit                |
|  * summary, source          * ventilation_status          * baseline_mode, switched_mode* co2_impact_per_unit_kg            |
|  * items (1:N ActionItem)   * safety_disclosure           * distance_km, co2_saved_kg   * duration_days, difficulty         |
|                             * items (1:N IndoorItem)      * logged_at, created_at       * is_active, start_date, end_date   |
+-----------------------------+-----------------------------+-----------------------------+-----------------------------------+
|  CHALLENGE_PARTICIPATIONS                                 RECOMMENDATION_RECORDS                                            |
|  * id (PK), user_id (FK), challenge_id (FK)               * id (PK), user_id (FK)                                           |
|  * progress_value, is_completed, joined_at, completed_at   * summary, generation_source, environmental_context, created_at     |
+-----------------------------------------------------------------------------------------------------------------------------+
```

---

## 5. API Reference & Security Matrix

| Method | Endpoint | Description | Security / Rate Limit |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user with password validation | Public, hashed bcrypt |
| `POST` | `/api/auth/login` | Authenticate user & issue signed JWT | Public, rate-limited |
| `GET` | `/api/auth/me` | Fetch authenticated user with profiles | **JWT Required** |
| `GET` | `/api/users/profile` | Get user profile & location | **JWT Required** |
| `PUT` | `/api/users/profile` | Update user location & demographics | **JWT Required**, validated |
| `POST` | `/api/users/onboarding` | Atomically submit 5-step onboarding profile | **JWT Required**, validated |
| `GET` | `/api/recommendations/status` | Check Gemini AI & Fallback availability | Public |
| `GET` | `/api/recommendations/personalized` | Generate personalized environmental advice | **JWT Required**, 60 req/min |
| `POST` | `/api/recommendations/chat` | Conversational Air Quality Assistant | **JWT Required**, 60 req/min, 1000 char max |
| `GET` | `/api/planner/today` | Fetch today's personalized daily action plan | **JWT Required** |
| `POST` | `/api/planner/generate` | Force regenerate daily plan checklist | **JWT Required**, 60 req/min |
| `PATCH`| `/api/planner/items/{id}` | Toggle action item completion | **JWT Required**, user-scoped |
| `GET` | `/api/indoor/guidance` | Get room-by-room indoor air quality plan | **JWT Required** |
| `POST` | `/api/indoor/refresh` | Regenerate indoor guidance with live telemetry | **JWT Required**, 60 req/min |
| `PATCH`| `/api/indoor/items/{id}` | Toggle indoor item completion | **JWT Required**, user-scoped |
| `GET` | `/api/impact/summary` | Get commute footprint & logged carbon savings | **JWT Required** |
| `POST` | `/api/impact/log` | Record sustainable transport mode shift | **JWT Required**, validated bounds |
| `DELETE`| `/api/impact/log/{id}` | Remove a logged sustainability action | **JWT Required**, user-scoped |
| `GET` | `/api/simulator/defaults` | Get user commute baseline & presets | **JWT Required** |
| `POST` | `/api/simulator/run` | Run deterministic what-if scenario math | **JWT Required**, bounded sliders |
| `GET` | `/api/community/overview` | Collective impact, challenges & leaderboard | **JWT Required**, zero PII leak |
| `POST` | `/api/community/challenges/{id}/join` | Enroll in clean-air community quest | **JWT Required** |
| `POST` | `/api/community/challenges/{id}/progress` | Log progress unit and save carbon | **JWT Required**, bounded increment |
| `DELETE`| `/api/community/challenges/{id}/leave` | Withdraw from challenge | **JWT Required** |

---

## 6. Local Setup & Installation

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm 9+
- Git

### 1. Backend Setup

```bash
# Clone the repository
git clone https://github.com/ayush-g04/PavitraAir.git
cd PavitraAir/backend

# Create and activate virtual environment
python -m venv venv
# On Windows:
.\venv\Scripts\Activate.ps1
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
copy .env.example .env
# Edit .env with your GEMINI_API_KEY (optional - fallback activates automatically if omitted)

# Apply database migrations to head
alembic upgrade head

# Start FastAPI development server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API documentation will be available at:
- Swagger UI: `http://localhost:8000/api/docs`
- ReDoc: `http://localhost:8000/api/redoc`

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd ../frontend

# Install dependencies
npm install

# Configure environment variables
copy .env.example .env

# Start Vite development server
npm run dev
```

Open your browser at `http://localhost:5173`.

---

## 7. Verification & Automated Test Suites

PavitraAir features a comprehensive test suite across backend API endpoints, AI fallback engines, rate limiters, database migrations, and frontend React components:

```bash
# Run all Backend Pytest Suites (Security, Recommendations, Planner, Indoor, Impact, Simulator, Community)
cd backend
pytest -v

# Run all Frontend Vitest Suites (Component Rendering, State, Error Boundaries, A11y)
cd ../frontend
npm test -- --run

# Run TypeScript Strict Compilation Check
npx tsc --noEmit

# Run Vite Production Build with Code-Splitting Verification
npm run build
```

### Test Suite Execution Summary
- **Backend Tests (`pytest`)**: 100+ tests covering authentication, route security, rate limiting, Pydantic bounds, Gemini SDK with fallback, diurnal planning, indoor source control, carbon math, and community challenges.
- **Frontend Tests (`vitest`)**: 57 tests passing across 8 test suites with 0 test failures.
- **TypeScript**: 0 errors (`noUnusedLocals: true`, `strict: true`).
- **Production Build**: 0 chunk warnings, initial bundle size 161 kB (gzip: 37 kB).

---

## 8. Production Deployment Guide

### Deployment Model: Vercel (Frontend) + Render / Fly.io (Backend) + Supabase (PostgreSQL)

#### Backend Deployment (Render / Docker)
1. Set the build command:
   ```bash
   pip install -r requirements.txt && alembic upgrade head
   ```
2. Set the start command:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```
3. Set environment variables in Render:
   - `ENVIRONMENT=production`
   - `DEBUG=False`
   - `DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<dbname>`
   - `SECRET_KEY=<generate-secure-random-64-char-secret>`
   - `BACKEND_CORS_ORIGINS=["https://pavitraair.vercel.app"]`
   - `GEMINI_API_KEY=<your-production-gemini-key>`

#### Frontend Deployment (Vercel)
1. Import repository and set root directory to `frontend`.
2. Framework Preset: **Vite**.
3. Set environment variable:
   - `VITE_API_BASE_URL=https://pavitraair-backend.onrender.com`
4. Build command: `npm run build`
5. Output directory: `dist`

---

## 9. Scientific Methodologies & Citations

1. **Air Quality Standard Breakpoints**: Calculated using **US EPA PM2.5 / PM10 breakpoints** (40 CFR Part 58). Clearly disclosed as distinct from the Indian CPCB National Air Quality Index.
2. **Atmospheric Forecast Telemetry**: Provided by **Open-Meteo.com** under the Creative Commons Attribution 4.0 International license (CC BY 4.0), integrating data from Copernicus CAMS (Europe) and NOAA GFS (USA).
3. **Transportation Emission Factors**: Derived from the **IPCC Guidelines for National Greenhouse Gas Inventories** and the **Central Electricity Authority (CEA) CO₂ Baseline Database for the Indian Power Sector**:
   - Petrol Car: $0.170\text{ kg CO}_2\text{e}/\text{km}$
   - Diesel Car: $0.165\text{ kg CO}_2\text{e}/\text{km}$
   - Two-Wheeler / Scooter: $0.055\text{ kg CO}_2\text{e}/\text{km}$
   - Electric Vehicle: $0.053\text{ kg CO}_2\text{e}/\text{km}$
   - Diesel City Bus: $0.089\text{ kg CO}_2\text{e}/\text{passenger-km}$
   - Rapid Electric Metro: $0.015\text{ kg CO}_2\text{e}/\text{passenger-km}$
   - Cycling / Walking: $0.000\text{ kg CO}_2\text{e}/\text{km}$
4. **Tree Seedling Equivalence**: Based on the **US EPA Greenhouse Gas Equivalencies Calculator**, where 1 urban tree seedling grown for 10 years sequester approximately $21.77\text{ kg CO}_2$.

---

## 10. License

This project is licensed under the **MIT License**. Environmental data is provided by Open-Meteo under **CC BY 4.0**.
