# PavitraAir Architecture Documentation

## 1. System Overview

PavitraAir is an AI-powered environmental intelligence and lifestyle health platform designed for urban dwellers navigating severe seasonal air pollution and winter smog. It delivers hyper-personalized, actionable daily guidance covering outdoor exposure, daily routines, indoor air quality optimization, sustainable transit choices, and community clean-air challenges.

The system uses a **Dual-Path Architecture**:
1. **AI Synthesis (Primary)**: Google Gemini (`gemini-3.6-flash` with automatic fallback to `gemini-3.5-flash` / `gemini-3.6-pro`) crafts contextual, conversational, and tailored advice with prompt-injection defenses and structured JSON schemas.
2. **Deterministic Rules Engines (Fallback & Offline)**: Transparent, peer-reviewed mathematical and rule-based fallback engines guarantee 100% platform availability, even during complete AI API outages, quota exhaustion, or network interruptions.

```mermaid
graph TD
    User([User Browser / PWA]) -->|HTTPS / WSS| Frontend[React 18 + TypeScript + Vite + Tailwind]
    Frontend -->|REST API / Bearer + HttpOnly Cookies| Backend[FastAPI Application Backend]
    
    subgraph Security & Middleware Layer
        Backend --> RateLimiter[Sliding Window Rate Limiter]
        Backend --> CSRFCheck[CSRF X-Requested-With Guard]
        Backend --> AuthModule[JWT Auth + Revocation Blocklist]
    end
    
    subgraph Core Services & AI Engine
        Backend --> LocResolver[Location Resolver & Cache]
        Backend --> AQIService[Open-Meteo Air Quality & Weather API]
        Backend --> RecEngine[Recommendation Engine]
        Backend --> PlanEngine[Daily Action Planner Engine]
        Backend --> IndoorEngine[Indoor Air Quality Optimizer]
        Backend --> ImpactEngine[Deterministic Carbon Impact Calculator]
        Backend --> SimEngine[What-If Scenario Simulator]
        Backend --> CommEngine[Community Challenges & Leaderboards]
        
        RecEngine --> GeminiProvider[Gemini AI Provider SDK]
        PlanEngine --> GeminiProvider
        IndoorEngine --> GeminiProvider
        
        RecEngine --> DetFallback[Deterministic Rule Fallback]
        PlanEngine --> DetFallback
        IndoorEngine --> DetFallback
    end

    subgraph Data Persistence Layer
        Backend --> SQLite[(SQLite / PostgreSQL via SQLAlchemy 2.0)]
        SQLite --> Users[users]
        SQLite --> Plans[daily_action_plans]
        SQLite --> IndoorPlans[indoor_guidance_plans]
        SQLite --> ImpactLogs[sustainability_action_logs]
        SQLite --> Challenges[community_challenges & participations]
        SQLite --> RevokedTokens[revoked_tokens]
    end
```

---

## 2. Component Architecture

### 2.1 Backend (`/backend`)
- **Framework**: FastAPI (Python 3.11+) with asynchronous ASGI concurrency.
- **Database ORM**: SQLAlchemy 2.0 with Alembic database migrations.
- **Validation**: Pydantic v2 schemas for strict input sanitization and response contracts.
- **AI Integration**: Google GenAI official SDK (`google.genai`) with structured output schemas (`response_schema`), temperature tuning, and exponential backoff retry.
- **Security**:
  - Rotating refresh tokens in `HttpOnly; SameSite=Lax; Secure` cookies.
  - Access tokens delivered in-memory and authenticated via `Authorization: Bearer <token>`.
  - In-database token revocation blocklist (`RevokedToken` model) with automatic expired-token vacuuming.
  - Custom header validation (`X-Requested-With: XMLHttpRequest`) to neutralize cross-site request forgery.
  - Sliding-window rate limiter bounded to 10,000 active keys with `Retry-After: 60` backpressure.
  - Comprehensive HTTP security headers (Content Security Policy, Strict-Transport-Security, X-Content-Type-Options, X-Frame-Options, Permissions-Policy).
  - 1 MB request body ceiling middleware to prevent resource exhaustion attacks.

### 2.2 Frontend (`/frontend`)
- **Framework**: React 18 with TypeScript in strict mode.
- **Build Tool**: Vite with production asset hashing, lazy chunk splitting, and initial bundle entry $\le 90\,\text{kB}$ gzip.
- **Architecture**: Modular feature-first directory layout:
  - `src/features/{landing,auth,onboarding,dashboard/{aqi,planner,indoor,simulator,impact,community,chat,settings}}`
  - `src/shared/{components,hooks,utils,types}`
  - `src/api/{client.ts, auth.ts, air.ts, planner.ts, indoor.ts, simulator.ts, impact.ts, community.ts, chat.ts, index.ts}`
  - `src/features/demo/` for mock telemetry and offline data.
- **Styling**: Tailwind CSS with Radix UI / Lucide icon primitives and dark/light system adaptation.
- **State Management**: React Context (`AuthContext`, `I18nContext`) with background cookie token refresh and in-memory access token storage.
- **Accessibility**: WCAG 2.1 AA compliant, ARIA landmarks, `skip-to-content` navigation, high-contrast color ratios ($\ge 4.5:1$), and automated `vitest-axe` verification.

---

## 3. Data Flow & Dual-Path Fallback

### 3.1 Telemetry & Location Pipeline
1. Client requests environmental data or personal recommendations.
2. `LocationResolver` queries Open-Meteo Geocoding / Nominatim with an in-memory TTL cache to resolve coordinates while shielding user location privacy.
3. `AirQualityService` and `WeatherService` query Open-Meteo's atmospheric models (Copernicus/CAMS, NOAA) for US AQI, PM2.5, PM10, ozone, carbon monoxide, nitrogen dioxide, humidity, temperature, and wind.
4. Data is mapped to EPA breakpoints (US AQI 0–500) and Indian CPCB scales transparently without confusing standards.

### 3.2 Dual-Path AI & Deterministic Fallback Strategy
To guarantee resilient 24/7 availability under extreme pollution conditions (when citizens need advice most), every generative feature has a 1-to-1 deterministic counterpart:

| Feature | Primary AI Path | Deterministic Fallback Engine |
| :--- | :--- | :--- |
| **Personalized Recommendations** | Gemini 3.6 Flash (`generate_recommendations`) | `RecommendationRulesEngine` (EPA/WHO risk matrix matching) |
| **Daily Action Planner** | Gemini 3.6 Flash (`generate_daily_action_plan`) | `ActionPlanEngine` (Diurnal inversion heuristics) |
| **Indoor Air Optimizer** | Gemini 3.6 Flash (`generate_indoor_guidance`) | `IndoorAirEngine` (Outdoor AQI thresholding & zone rules) |
| **Carbon Impact & Simulator** | Deterministic Equation Model | `ImpactEngine` / `SimulatorEngine` (IPCC/AR6 factors) |
| **Conversational Chatbot** | Gemini 3.6 Flash (`generate_chat_response`) | Guardrailed safety refusal & EPA factbook retrieval |

```mermaid
sequenceDiagram
    autonumber
    actor User as Authenticated User
    participant Router as API Router
    participant Service as Service Engine
    participant Gemini as Gemini AI Provider
    participant Rules as Deterministic Rule Engine
    participant DB as Database

    User->>Router: GET /api/recommendations/personalized
    Router->>Service: get_recommendations(user, live_aqi)
    alt Gemini Configured & Quota Available
        Service->>Gemini: generate_recommendations(context)
        Gemini-->>Service: Structured JSON Response
    else Gemini Error / Timeout / Unconfigured
        Service->>Rules: generate_fallback_recommendations(context)
        Rules-->>Service: Deterministic Safe Recommendations
    end
    Service->>DB: Record action/context
    Service-->>Router: Response (generation_source="gemini" | "deterministic_rules")
    Router-->>User: 200 OK + Personalized Guidance
```

---

## 4. Multi-Tenant Isolation & Privacy Model

- **Tenant Scoping**: All database queries for user resources (`DailyActionPlan`, `IndoorGuidancePlan`, `SustainabilityActionLog`, `ChallengeParticipation`) filter strictly by `user_id == current_user.id`.
- **Public Community Anonymity**: The community challenge leaderboard exposes only randomized display names (`EcoHero-4819`) and aggregated numbers. Emails, exact coordinates, and personal health demographics are never leaked into community payloads.
- **Prompt Injection Defense**: All user profile strings and chat inputs are encapsulated inside `<user_input>` XML tags with explicit system instructions prohibiting instruction hijacking.

---

## 5. Technology Stack Summary

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, `google-genai` |
| **Frontend** | React 18, TypeScript 5, Vite, Tailwind CSS, Lucide React, Vitest |
| **Testing** | Pytest, Pytest-Asyncio, Coverage.py, Hypothesis, Vitest, Vitest-Axe |
| **Quality** | Ruff (Linter & Formatter), Mypy (Strict Types), ESLint 9, Prettier |
| **Telemetry** | Open-Meteo Air Quality & Weather API (CC BY 4.0), Open-Meteo Geocoding |
