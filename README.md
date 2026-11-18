# PavitraAir — Breathe Pure. Live Better.

> An AI-powered clean air intelligence and sustainable living platform designed to help individuals, families, and communities navigate severe winter smog and urban air pollution.

---

## 1. Project Overview

**PavitraAir** is an environmental technology platform engineered to bridge the gap between abstract air quality numbers and actionable, daily lifestyle protection. During peak winter smog and thermal inversion events, urban citizens need timely, scientifically sound guidance: safe exercise windows, low-emission commute routes, smart indoor air purification schedules, and community sustainability initiatives.

### Phase 2: Real-Time Air Quality Intelligence (Open-Meteo Integration)
In Phase 2, PavitraAir connects to live atmospheric data feeds powered by Open-Meteo APIs, replacing static demonstrations with real-time pollution metrics, hourly forecasts, historical trends, weather dispersion telemetry, and interactive location search.

---

## 2. Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 6
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Data Visualization**: Recharts
- **Testing**: Vitest, Happy-DOM, Testing Library

### Backend
- **Framework**: Python 3.11+, FastAPI
- **HTTP Client**: HTTPX (Async HTTP client with timeouts & connection pooling)
- **ORM**: SQLAlchemy 2.0
- **Database Migrations**: Alembic
- **Validation**: Pydantic v2 & Pydantic Settings
- **Testing**: Pytest & HTTPX TestClient

### External APIs
- **Open-Meteo Air Quality API**: Atmospheric model forecasts (Copernicus / CAMS, NOAA)
- **Open-Meteo Weather Forecast API**: Temperature, humidity, wind vectors, and sky conditions
- **Open-Meteo Geocoding API**: Global city and coordinate resolution with Indian regional prioritization

### Database
- **Primary Architecture**: PostgreSQL
- **Development Fallback**: SQLite (zero-configuration local prototyping)

---

## 3. Data Sources & Transparent Attribution

| Stream | Provider | Underlying Models | Attribution & Licensing |
|---|---|---|---|
| **Air Quality** | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) | Copernicus Atmosphere Monitoring Service (CAMS), NOAA GFS | Creative Commons Attribution 4.0 International (CC BY 4.0) |
| **Weather** | [Open-Meteo Weather API](https://open-meteo.com/en/docs) | ECMWF, DWD ICON, NOAA GFS | Creative Commons Attribution 4.0 International (CC BY 4.0) |
| **Geocoding** | [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) | OpenStreetMap, GeoNames | ODbL / Open-Meteo terms |

> **Crucial AQI Standard Note**: All AQI figures displayed by PavitraAir from Open-Meteo are calculated according to the **US EPA AQI Standard (0–500)**. This is distinct from the Indian Central Pollution Control Board (CPCB) National AQI. Absolute particulate concentrations ($PM_{2.5}$ and $PM_{10}$ in $\mu\text{g/m}^3$) are reported independently as physical measurements.

---

## 4. US AQI Breakpoints & Rule-Based Guidance

| US AQI Range | Category | Color Indicator | Alert & Guidance |
|---|---|---|---|
| **0 – 50** | **Good** | Emerald (`#059669`) | Air quality is considered satisfactory; poses little or no risk. Ideal for outdoor activity. |
| **51 – 100** | **Moderate** | Amber (`#D97706`) | Air quality is acceptable. Unusually sensitive individuals should monitor conditions. |
| **101 – 150** | **Unhealthy for Sensitive Groups** | Orange (`#EA580C`) | Children, elderly, and individuals with respiratory conditions should reduce prolonged outdoor exertion. |
| **151 – 200** | **Unhealthy** | Red (`#DC2626`) | Everyone may begin to experience health effects. Keep windows sealed during morning smog hours; wear N95 in open transit. |
| **201 – 300** | **Very Unhealthy** | Purple (`#7C3AED`) | Health alert: Significant risk of adverse effects for everyone. Avoid unnecessary outdoor exertion; run indoor HEPA filters. |
| **301 – 500+** | **Hazardous** | Maroon (`#581C87`) | Health warning of emergency conditions. Stay indoors, seal gaps, and minimize outdoor exposure. |

---

## 5. API Endpoints

### Air Quality (`/api/air-quality`)
- **`GET /api/air-quality/current`**
  - **Query Params**: `latitude` (float), `longitude` (float), `location` (string optional)
  - **Response**: Live US AQI, category, $PM_{2.5}$, $PM_{10}$, $CO$, $NO_2$, $SO_2$, $O_3$, temperature, humidity, wind vectors, rule-based insight, and transparent data source metadata.
- **`GET /api/air-quality/forecast`**
  - **Query Params**: `latitude` (float), `longitude` (float), `forecast_days` (int 1–5)
  - **Response**: Hourly forecasted US AQI, $PM_{2.5}$, and $PM_{10}$ up to 5 days.
- **`GET /api/air-quality/history`**
  - **Query Params**: `latitude` (float), `longitude` (float), `past_days` (int 1–7)
  - **Response**: Historical hourly pollution records from atmospheric reanalysis models.

### Weather (`/api/weather`)
- **`GET /api/weather/current`**
  - **Query Params**: `latitude` (float), `longitude` (float)
  - **Response**: Temperature (°C), apparent temperature (°C), relative humidity (%), wind speed (km/h), wind direction (degrees and 16-point compass), weather description, and WMO code.
- **`GET /api/weather/forecast`**
  - **Query Params**: `latitude` (float), `longitude` (float), `forecast_days` (int 1–7)
  - **Response**: Hourly weather forecast for temperature, humidity, and wind.

### Locations (`/api/locations`)
- **`GET /api/locations/search`**
  - **Query Params**: `query` (string), `count` (int optional, default 10)
  - **Response**: Matching cities with state, country, latitude, and longitude, prioritizing Indian urban hubs.
- **`GET /api/locations/default`**
  - **Response**: Curated list of major Indian urban centers (Ahmedabad, New Delhi, Mumbai, Bengaluru, Kolkata, Hyderabad, Pune, Chennai, Jaipur, Lucknow, Chandigarh, Bhopal).

### System (`/api`)
- **`GET /api/health`**: Diagnostic check verifying database connectivity, environment, and server vitals.

---

## 6. Installation & Execution Guide

### Prerequisites
- Node.js (v18.0.0 or higher) & npm
- Python (v3.10 or higher)

---

### Backend Setup

1. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```

2. **Create and activate a virtual environment**:
   - **Windows**:
     ```powershell
     python -m venv venv
     .\venv\Scripts\activate
     ```
   - **Linux / macOS**:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run Database Migrations (Alembic)**:
   ```bash
   alembic upgrade head
   ```

5. **Start the FastAPI Backend**:
   ```bash
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   - **Interactive API Docs (Swagger UI)**: [http://localhost:8000/api/docs](http://localhost:8000/api/docs)
   - **Health Check Endpoint**: [http://localhost:8000/api/health](http://localhost:8000/api/health)

6. **Run Backend Automated Tests**:
   ```bash
   pytest tests -v
   ```

---

### Frontend Setup

1. **Navigate to the frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install npm dependencies**:
   ```bash
   npm install
   ```

3. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   Open your browser to: [http://localhost:5173](http://localhost:5173)

4. **Run Frontend Automated Tests**:
   ```bash
   npm run test
   ```

5. **Compile Production Bundle**:
   ```bash
   npm run build
   ```

---

## 7. Features Intentionally Deferred (Phase 3 & Beyond)

1. **Gemini / GenAI Personal Assistant**: Direct LLM conversational agent and automated personalized advisory synthesis will be integrated in Phase 3.
2. **Physical Monitoring-Station Hardware Ingestion**: Real-time physical sensor IoT streams and CPCB station scraping.
3. **What-If Urban Simulator**: Interactive traffic policy and meteorological simulation engine.
4. **Community Challenges & Social Leagues**: Neighborhood challenge gamification and leaderboards.
