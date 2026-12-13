# 5-Minute Walkthrough & Demo Script — PavitraAir

Walkthrough covering the full PavitraAir workflow across telemetry, planning, indoor air protection, impact accounting, and trilingual UI.

---

## 1. Starting the Application

```bash
# Terminal 1 — Backend (http://127.0.0.1:8000/api/health)
cd backend
source .venv/bin/activate  # Windows: .venv\Scripts\activate
alembic upgrade head
uvicorn app.main:app --port 8000 --reload

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

---

## 2. Guided Feature Walkthrough

1. **Landing, Language Switch & Onboarding (`0:00 – 0:45`)**
   - Open `http://localhost:5173`, inspect the WCAG 2.1 AA skip link (`#main-content`), and toggle **EN / हिंदी / ગુજરાતી** to verify trilingual localization.
   - Sign in with a seeded account (`aarav.sharma@example.com` / `SecurePassword123!`) or register a new user, then complete city, household (children/elderly), commute mode, and purifier onboarding.

2. **Live Telemetry & Smog Day Demo (`0:45 – 1:45`)**
   - View real-time US AQI, Indian CPCB NAQI, $\text{PM}_{2.5}$, $\text{PM}_{10}$, and weather telemetry from Open-Meteo.
   - Toggle **Smog Day Demo** to inspect a severe winter episode (`US AQI 385`) alongside statutory **CAQM GRAP Stage IV** advisories and diurnal inversion windows (`06:00–10:00` trap, `12:00–16:00` dispersal, `18:00–22:00` surge).
   - Switch between the chart and its accessible `<table>` data view.

3. **Recommendations & Daily Action Planner (`1:45 – 2:30`)**
   - Review household-aware guidance generated via Gemini (or deterministic fallback rules).
   - Open **Daily Action Planner**, inspect **Morning / Afternoon / Evening** checklists, and toggle task completion (persisted per user and date).

4. **Indoor Air Coach (`2:30 – 3:15`)**
   - Open **Indoor Air** for room-by-room sealing and purification checklists across Living Area, Bedroom, Kitchen, and Maintenance.
   - Enter room floor area and ceiling height in the CADR sizing tool to compute required purifier airflow ($5\times$ ACH target).

5. **Impact Tracker & What-If Simulator (`3:15 – 4:00`)**
   - Open **Impact Tracker** to log a commute mode shift (e.g., 15 km Metro switch) and see $\text{CO}_2\text{e}$ savings update using IPCC/CEA factors.
   - Open **What-If Simulator**, adjust commute distance, mode, and remote-work days, and inspect projected annual carbon, fuel cost, and $\text{PM}_{2.5}$ exposure reductions.

6. **Community Challenges & AI Assistant (`4:00 – 5:00`)**
   - Open **Community** to view aggregated impact metrics (without exposing user emails or coordinates), join a challenge, and log daily progress.
   - Open **Air Quality Assistant** and ask a question such as *"What CAQM GRAP precautions apply to my commute today?"*.

---

## 3. Quick Verification Commands

```bash
cd backend && pytest --cov=app --cov-fail-under=90 -q
cd frontend && npm run lint && npx tsc --noEmit && npx vitest run --coverage
```
