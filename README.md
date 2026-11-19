# PavitraAir — Breathe Pure. Live Better.

> An AI-powered clean air intelligence and sustainable living platform designed to help individuals, families, and communities navigate severe winter smog and urban air pollution.

---

## 1. Project Overview

**PavitraAir** is an environmental technology platform engineered to bridge the gap between abstract air quality numbers and actionable, daily lifestyle protection. During peak winter smog and thermal inversion events, urban citizens need timely, scientifically sound guidance: safe exercise windows, low-emission commute routes, smart indoor air purification schedules, and community sustainability initiatives.

### Evolution Roadmap
- **Phase 1: Project Foundation** — Premium SaaS architecture, Tailwind design tokens, landing page, responsive dashboard scaffold, and SQLAlchemy models.
- **Phase 2: Real-Time Air Quality Intelligence** — Live atmospheric telemetry via Open-Meteo APIs (Air Quality, Weather Forecast, and Geocoding), caching, strict US AQI labeling, and data provenance.
- **Phase 3: Personalized User Intelligence & Lifestyle Profiling** — Secure user authentication (bcrypt + JWT), 5-step onboarding wizard, household vulnerability profiling, commute & lifestyle preferences, personalized dashboard, and persistent profile settings.
- **Phase 4: GenAI-Powered Personalized Recommendation Engine** — Google Gemini AI SDK integration (`gemini-2.5-flash`), robust deterministic rule fallback, lifestyle-context orchestration, historical recommendation persistence, and interactive Conversational Air Quality Assistant.

---

## 2. Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 6
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Data Visualization**: Recharts
- **State & Auth**: React Context (`AuthProvider`) with Bearer token management & localStorage persistence
- **Testing**: Vitest, Happy-DOM, Testing Library (23 test cases)

### Backend
- **Framework**: Python 3.11+, FastAPI
- **AI / LLM SDK**: Official `google-genai` SDK (`gemini-2.5-flash`) with structured schema generation
- **Security & Hashing**: `bcrypt` (salted rounds=12) & `PyJWT` (HS256 tokens)
- **HTTP Client**: HTTPX (Async HTTP client with timeouts & connection pooling)
- **ORM**: SQLAlchemy 2.0
- **Database Migrations**: Alembic
- **Validation**: Pydantic v2 & Pydantic Settings
- **Testing**: Pytest & FastAPI TestClient (40 test cases)

### External APIs
- **Open-Meteo Air Quality API**: Atmospheric model forecasts (Copernicus / CAMS, NOAA GFS)
- **Open-Meteo Weather Forecast API**: Temperature, humidity, wind vectors, and sky conditions
- **Open-Meteo Geocoding API**: Global city and coordinate resolution with Indian regional prioritization
- **Google Gemini API**: GenAI recommendation generation via `google.genai`

### Database
- **Primary Architecture**: PostgreSQL
- **Development Fallback**: SQLite (zero-configuration local prototyping)

---

## 3. Database Architecture (Phase 3 & Phase 4 Models)

```
       +------------------+
       |      USERS       |
       +------------------+
       | id (PK)          |
       | full_name        |
       | email (Unique)   |
       | password_hash    |
       | is_active        |
       | created_at       |
       | updated_at       |
       +--------+---------+
                |
                +----------------------------+---------------------------+---------------------------+
                | (1:1 cascade)              | (1:1 cascade)             | (1:1 cascade)             | (1:N cascade)
                v                            v                           v                           v
     +--------------------+       +----------------------+    +-------------------------+  +--------------------------+
     |   USER_PROFILES    |       |  HOUSEHOLD_MEMBERS   |    |  LIFESTYLE_PREFERENCES  |  |  RECOMMENDATION_RECORDS  |
     +--------------------+       +----------------------+    +-------------------------+  +--------------------------+
     | id (PK)            |       | id (PK)              |    | id (PK)                 |  | id (PK)                  |
     | user_id (FK, Unique|       | user_id (FK, Unique) |    | user_id (FK, Unique)    |  | user_id (FK)             |
     | age_group          |       | children_count (<12) |    | occupation              |  | summary                  |
     | city, state        |       | teenagers_count      |    | transportation_method   |  | recommendation_data(JSON)|
     | country            |       | adults_count (18-60) |    | commute_distance        |  | generation_source        |
     | latitude, longitude|       | elderly_count (>60)  |    | commute_time            |  | environmental_context    |
     | household_size     |       | created_at           |    | outdoor_time            |  | created_at               |
     | onboarding_complete|       | updated_at           |    | exercise_frequency      |  +--------------------------+
     | created_at         |       +----------------------+    | work_environment        |
     | updated_at         |                                   | has_air_purifier        |
     +--------------------+                                   | sustainability_interests|
                                                              | environmental_concerns  |
                                                              | created_at, updated_at  |
                                                              +-------------------------+
```

---

## 4. Multi-Step Onboarding Workflow

The Phase 3 onboarding experience establishes the lifestyle profile later ingested by the GenAI recommendation engine:

1. **Step 1: Basic Information**:
   - Full name, age group (`Below 12`, `12–17`, `18–35`, `36–60`, `Above 60`).
   - Integrated Open-Meteo location search with Indian urban station quick-picks.
   - Total household size slider.
2. **Step 2: Household Demographics**:
   - Member count breakdown: Children (<12), Teenagers (12–17), Adults (18–60), Elderly (>60).
   - Real-time consistency verification: validates that `children + teens + adults + elderly === household_size`.
3. **Step 3: Lifestyle & Commute**:
   - Occupation category (`Student`, `Working professional`, `Work from home`, `Homemaker`, `Other`).
   - Primary commute vehicle (`Two-wheeler`, `Car`, `Public transit`, `Walking`, `Cycling`, `Other`).
   - Daily commute distance, peak commute travel window, average outdoor hours, exercise frequency.
4. **Step 4: Environmental Preferences**:
   - Work environment (`Indoor`, `Outdoor`, `Mixed`).
   - Air purifier ownership toggle.
   - Multi-select sustainability interests (EV adoption, solar energy, urban greening, public transit).
   - Primary environmental concerns (winter smog, respiratory vulnerabilities, vehicle fumes, industrial emissions).
5. **Step 5: Profile Review & Activation**:
   - Consolidated preview of all 4 sections with single-click edit shortcuts.
   - Atomic database commit via `POST /api/users/onboarding`.
   - Direct launch into the personalized PavitraAir dashboard.

---

## 5. API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user with hashed password (bcrypt) and return JWT. | No |
| `POST` | `/api/auth/login` | Authenticate credentials and return signed JWT token. | No |
| `POST` | `/api/auth/logout` | Terminate client authentication session. | No |
| `GET` | `/api/auth/me` | Retrieve authenticated user record, profile, household, and lifestyle. | **Yes** (Bearer) |

### User Profile & Lifestyle (`/api/users`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/users/profile` | Retrieve demographic, location coordinates, and household size. | **Yes** (Bearer) |
| `PUT` | `/api/users/profile` | Update user personal details and primary location. | **Yes** (Bearer) |
| `GET` | `/api/users/onboarding` | Fetch current onboarding completion status. | **Yes** (Bearer) |
| `POST` | `/api/users/onboarding` | Atomically submit multi-step onboarding profile. | **Yes** (Bearer) |
| `PUT` | `/api/users/onboarding` | Update onboarding configuration. | **Yes** (Bearer) |
| `GET` | `/api/users/household` | Retrieve family age demographic counts. | **Yes** (Bearer) |
| `PUT` | `/api/users/household` | Update household members breakdown and sync total size. | **Yes** (Bearer) |
| `GET` | `/api/users/preferences` | Retrieve commuting habits, work environment, and concerns. | **Yes** (Bearer) |
| `PUT` | `/api/users/preferences` | Update lifestyle and sustainability preferences. | **Yes** (Bearer) |

### Recommendations & GenAI (`/api/recommendations`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/recommendations/personalized` | Generate personalized 3–5 recommendations via Gemini AI (or rule fallback) combining live Open-Meteo telemetry with user demographics. | **Yes** (Bearer) |
| `GET` | `/api/recommendations/history` | Retrieve chronological history of persisted recommendation batches. | **Yes** (Bearer) |
| `POST` | `/api/recommendations/chat` | Conversational assistant query utilizing contextual telemetry and user lifestyle profile. | **Yes** (Bearer) |
| `GET` | `/api/recommendations/status` | Public AI provider health and configuration status without exposing credentials. | No |

### Environmental Intelligence (`/api/air-quality` & `/api/weather`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/air-quality/current` | Live US AQI, $PM_{2.5}, PM_{10}$, trace gases ($CO, NO_2, SO_2, O_3$). | No |
| `GET` | `/api/air-quality/forecast` | Multi-day hourly air quality forecasts up to 5 days. | No |
| `GET` | `/api/air-quality/history` | Historical reanalysis model trend data (past 1–7 days). | No |
| `GET` | `/api/weather/current` | Temperature, apparent temp, humidity, wind vectors & compass. | No |
| `GET` | `/api/weather/forecast` | Hourly atmospheric weather forecasts. | No |
| `GET` | `/api/locations/search` | Open-Meteo Geocoding search prioritizing Indian cities. | No |
| `GET` | `/api/locations/default` | Curated Indian metropolitan stations. | No |

---

## 6. GenAI Recommendation Engine & Safety Architecture

1. **Google Gemini Integration**: Built using the official `google-genai` SDK (`gemini-2.5-flash`), with structured JSON output enforcement (`response_mime_type="application/json"`).
2. **Deterministic Rule-Based Fallback Engine**: If the Gemini API key is unconfigured, times out (>8s), or encounters rate-limiting (HTTP 429), the system transparently engages `generate_rule_based_recommendations()` to ensure zero downtime.
3. **Data Transparency & Standards**:
   - All air quality calculations are explicitly labeled as **US AQI (EPA Breakpoints)** and derived from Open-Meteo numerical weather forecasts (Copernicus / CAMS, NOAA GFS).
   - Clear distinction is documented noting that values are not equivalent to the Indian CPCB AQI.
4. **Safety & Responsible AI Constraints**:
   - **No Clinical Claims**: Guidance is preventive and lifestyle-focused; medical prescribing or clinical diagnosis is explicitly prohibited.
   - **No Dangerous Smog Ventilation**: During elevated AQI (>100), opening windows during morning inversion layers is blocked.
   - **Vulnerable Family Shielding**: Automatically prioritizes window sealing and indoor air cleaning when children (<12) or elderly (>60) reside in the household.
   - **Commute Specificity**: Two-wheeler and pedestrian commuters receive tailored N95 respirator and route precautions; enclosed car commuters receive cabin recirculation recommendations.
5. **Zero Secret Leaks**: `GEMINI_API_KEY` is loaded strictly on the backend via environment variables. Public endpoint `/api/recommendations/status` reports provider capability without revealing credentials.

---

## 7. Security & Privacy Architecture

1. **Password Encryption**: Passwords are never stored in plaintext. They are salted with 12 rounds of bcrypt. Password hashes are excluded from all Pydantic serialization schemas.
2. **Password Strength Policy**: Enforces a minimum of 8 characters, requiring at least one letter and one numeric digit.
3. **Stateless JWT Tokens**: Signed using HMAC-SHA256 (`HS256`) with configurable expiration (`ACCESS_TOKEN_EXPIRE_MINUTES`). The secret key is loaded exclusively from environment variables.
4. **Strict User Isolation**: All `/api/users/*` and `/api/recommendations/*` endpoints extract the user identity directly from the decoded JWT payload. Users cannot view, modify, or probe other users' personal profiles.
5. **No Medical Diagnoses**: The platform collects demographic age ranges and lifestyle exposure factors only; sensitive health records or clinical diagnoses are intentionally excluded.

---

## 8. Testing Suites

### Run Backend Unit & Integration Tests (40 passed)
```powershell
cd D:\PavitraAir\backend
.\venv\Scripts\python -m pytest tests -v
```

### Run Frontend Unit & Integration Tests (23 passed)
```powershell
cd D:\PavitraAir\frontend
npm test
```

### Run TypeScript & Production Build Verification
```powershell
cd D:\PavitraAir\frontend
npm run build
```

---

## 8. Development Setup & Launch Instructions

### 1. Backend Service
```powershell
cd D:\PavitraAir\backend
.\venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- Interactive Swagger Documentation: `http://localhost:8000/api/docs`
- Redoc Documentation: `http://localhost:8000/api/redoc`

### 2. Frontend Application
```powershell
cd D:\PavitraAir\frontend
npm run dev
```
- Web Application: `http://localhost:5173`
