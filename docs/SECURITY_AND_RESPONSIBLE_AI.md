# Security & Responsible AI Architecture — PavitraAir

**Repository:** `PavitraAir/` (FastAPI + React 18 / Vite / TypeScript)  
**Standard:** ISO 27001 & OWASP Top 10 Security Architecture; WHO/CPCB Environmental Safety Guidelines  

---

## 1. Security Architecture & Threat Modeling

### 1.1 In-Memory JWT & HttpOnly Session Management
- **Zero LocalStorage Access Token Storage**: The application stores JWT access tokens strictly in JavaScript memory (`ApiTransport` instance). No access tokens are ever placed in `localStorage` or `sessionStorage`, eliminating exposure to XSS token theft.
- **Background Session Restoration**: On page load, `ApiTransport` requests `/api/auth/refresh`. The server checks the `HttpOnly; SameSite=Lax; Secure` cookie and issues a fresh 30-minute access token.
- **CSRF Defense**: State-changing endpoints require explicit `X-Requested-With: XMLHttpRequest` and validate CSRF cookie tokens (`pavitraair_csrf`).

### 1.2 Content Security Policy (CSP)
- CSP header removes `'unsafe-inline'` from `script-src`:
  ```http
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://air-quality-api.open-meteo.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
  ```

### 1.3 Tenant Isolation & Authorization
- All user-specific records (`DailyActionPlan`, `IndoorGuidancePlan`, `SustainabilityActionLog`, `ChallengeParticipation`, `UserProfile`) are strictly foreign-keyed to `users.id` with `ondelete="CASCADE"`.
- Every SQL query filters explicitly on `user_id == current_user.id`.
- Automated tenant isolation suite (`backend/tests/api/test_tenant_isolation.py`) enforces 9 distinct multi-tenant authorization scenarios.

### 1.4 Rate Limiting & Input Validation
- **Sliding-Window Rate Limiter**: Configured with a sliding window (`MAX_TRACKED_KEYS = 10,000`, 60 req/min for AI endpoints, returning `429 Too Many Requests` with a `Retry-After: 60` header).
- **Payload Constraints**: Maximum request body size capped at 1 MB (returning HTTP 413).
- **Pydantic v2 Bounds Checking**: All incoming payloads enforce strict bounds on string lengths, geographic coordinates, and positive numeric metrics.

---

## 2. Responsible AI Guardrails

### 2.1 Medical Non-Diagnostic Guardrails
- **Environmental Lifestyle Advice Only**: PavitraAir is strictly an environmental risk mitigation system, NOT a medical diagnostic or prescription tool.
- **Prohibited Medical Claims**: Prompts prohibit claiming that any lifestyle action or purifier "cures", "treats", "reverses", or "diagnoses" clinical ailments (asthma, COPD, bronchitis, cardiovascular disease).
- **Mandatory Disclaimers**: Every response includes:
  > *"Preventive environmental lifestyle advice based on atmospheric models. Not a substitute for personalized medical diagnosis or physician directives."*
- **Acute Distress Deflection**: Acute respiratory distress inputs trigger emergency helpline guidance and immediate medical referral directives.

### 2.2 Prompt-Injection Mitigation
- All user inputs inside prompts are strictly isolated within fenced `<user_input>` XML tags.
- Structural schema output enforcement via Pydantic response models ensures the LLM returns well-typed JSON rather than arbitrary text.

### 2.3 Deterministic Fallback Engine
- When offline or when the Gemini API is unreachable/rate-limited, PavitraAir activates 100% deterministic, rule-based guidance derived directly from CPCB breakpoints and atmospheric physics.
- The generation source is clearly surfaced to the user (`gemini` vs `rule_fallback`).

---

## 3. Scientific Transparency & Data Attribution

| Data Type | Primary Source | Methodology / Standard | License / Attribution |
| :--- | :--- | :--- | :--- |
| **Atmospheric Telemetry** | Open-Meteo Air Quality API | Numerical models (Copernicus CAMS, NOAA GFS/GEOS-CF) | Open-Meteo.com (CC BY 4.0) |
| **Meteorological Conditions** | Open-Meteo Weather API | High-resolution national weather models (ECMWF, DWD) | Open-Meteo.com (CC BY 4.0) |
| **Indian NAQI Breakpoints** | Central Pollution Control Board (CPCB) | MoEFCC Notification No. B-29016/20/90/PCI-I | Ministry of Env, Forest & Climate Change |
| **GRAP Directives** | Commission for Air Quality Management (CAQM) | Statutory Graded Response Action Plan for NCR | CAQM Gazette Orders |
| **Transportation Emission Factors** | IPCC AR6 & UK DEFRA / CEA India | Well-to-Wheel (WTW) lifecycle emissions factors | IPCC / CEA India Standard |
