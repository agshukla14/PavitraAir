# Problem Statement Alignment — PavitraAir

## Challenge Scope
**"Navigating Severe Urban Winter Smog & Lifestyle Air Quality"**

During North Indian and global urban winters (notably across the Indo-Gangetic Plain including Delhi-NCR, Lucknow, Patna, and Kolkata), millions of citizens face severe, hazardous atmospheric pollution episodes. Ambient particulate matter ($\text{PM}_{2.5}$ and $\text{PM}_{10}$) routinely exceeds World Health Organization (WHO) 24-hour guidelines by 10 to 30 times, triggering acute respiratory distress, cardiovascular strain, and severe lifestyle disruption.

PavitraAir was engineered specifically to address this challenge through **hyper-personalized, scientifically rigorous, actionable daily guidance** powered by Google Gemini models with guaranteed **100% deterministic fallback engines**.

---

## 1. Atmospheric Science of Severe Urban Winter Smog

### 1.1 The Ground Radiation Inversion Phenomenon
In standard atmospheric conditions, air temperature decreases with altitude (environmental lapse rate), allowing warm air containing ground-level pollutants to rise and disperse vertically through convection.

During North Indian winter months (November through February), long, clear nights cause rapid radiative cooling of the earth's surface. The ground cools the thin air layer immediately above it faster than the higher atmosphere, creating a **thermal radiation inversion** (temperature increasing with altitude).
- **Planetary Boundary Layer (PBL) Collapse**: While summer mixing depths reach 1,500–2,500 meters, winter nocturnal mixing heights collapse to **50–150 meters**.
- **The "Atmospheric Lid"**: The warm inversion layer acts as an impenetrable lid, trapping particulate matter, carbon monoxide, nitrogen dioxide, and volatile organic compounds close to the ground where people live, commute, and breathe.

### 1.2 Diurnal Smog Cycles & Exposure Windows
PavitraAir models the diurnal evolution of the atmospheric boundary layer:

1. **Morning Inversion Window (06:00 – 10:00)**:
   - Peak ground-level particulate concentration due to nocturnal accumulation + morning commuter rush hour.
   - Cold, humid conditions promote hygroscopic growth of sulfate and nitrate aerosols into thick toxic smog.
   - **PavitraAir Strategy**: Strongly advises against outdoor physical exercise; directs windows to remain sealed; schedules high-efficiency indoor air purification.

2. **Solar Convective Dispersal Window (12:00 – 16:00)**:
   - Midday solar insolation warms the earth's surface, breaking the ground inversion and expanding the boundary layer to 800–1,200 meters.
   - Particulates dilute vertically; ambient concentrations reach their daily diurnal minimum.
   - **PavitraAir Strategy**: Designates this window as the primary opportunity for brief natural indoor cross-ventilation (if outdoor AQI is moderate) or essential outdoor errands and transit.

3. **Evening Peak Smog Surge (18:00 – 22:00)**:
   - Sunset causes rapid ground radiative cooling and boundary layer re-collapse, coinciding with evening vehicular gridlock and localized heating emissions.
   - **PavitraAir Strategy**: Issues commute defense alerts (in-cabin recirculating air, certified N95 respirators) and advises resealing home windows before dusk.

4. **Vulnerable Child School Commute Risk (07:00 – 09:00)**:
   - Coincides precisely with peak inversion severity. Children breathe faster per unit body weight and inhale deeper into developing lung tissue.
   - **PavitraAir Strategy**: Issues targeted school run advisories, urging enclosed transport or snug-fitting child-certified respirators.

---

## 2. Regulatory Alignment: CAQM Graded Response Action Plan (GRAP)

PavitraAir natively incorporates the official statutory framework of the **Commission for Air Quality Management in NCR & Adjoining Areas (CAQM)** and the **Central Pollution Control Board (CPCB)**:

| GRAP Stage | CPCB NAQI Range | Severity Category | Mandatory Public & Civic Restrictions | PavitraAir Automated Lifestyle Directives |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 0** | 0 – 200 | Good to Moderate | Baseline normal operations | Standard vehicle emission compliance; outdoor exercise permitted. |
| **Stage I** | 201 – 300 | Poor | Anti-smog guns; mechanized sweeping; strict dust suppression at construction sites (>500 sq.m); ban on open biomass burning. | "Red Light On, Gaadi Off" vehicle idling alert; check home window seals; PUC certification check. |
| **Stage II** | 301 – 400 | Very Poor | Ban on diesel generator sets; municipal parking fee hikes to disincentivize private vehicles; increased metro frequency. | Shift commute from private car to metro/bus; run bedroom HEPA purifier; avoid morning runs. |
| **Stage III** | 401 – 450 | Severe | **Strict ban on plying of BS-III Petrol and BS-IV Diesel 4-wheelers (LMVs)**; halt on non-essential construction & demolition; primary school hybrid mode. | Immediate alert: do not operate BS-III/IV vehicles; transition primary students to indoor learning; wear N95 in transit. |
| **Stage IV** | > 450 | Severe+ (Emergency) | Ban on commercial diesel trucks; halt on public linear infrastructure construction; **mandatory 50% Work-From-Home (WFH)**; closure of schools. | High-priority emergency alert: execute 100% remote work if possible; seal indoor door/window gaps; zero unmasked outdoor exposure. |

---

## 3. Dual AQI Systems: Scientific Transparency

Unlike simplistic apps that confuse disparate standards, PavitraAir maintains explicit scientific separation:
- **US EPA AQI (0–500)**: Utilized by global atmospheric satellite and numerical reanalysis models (Copernicus/CAMS, NOAA via Open-Meteo).
- **Indian National AQI (CPCB / MoEFCC)**: Calculated via piecewise linear sub-index interpolation across Indian standard concentration breakpoints ($\text{PM}_{2.5}$ 24-hr standard: $60\,\mu\text{g/m}^3$ vs US EPA $35\,\mu\text{g/m}^3$).
- Every dashboard and API response explicitly provides both metrics with attribution and methodology notes.

---

## 4. Hyper-Personalization Engine: Individualized Smog Protection

PavitraAir rejects generic "one-size-fits-all" warnings. Every recommendation, action plan, and simulation adapts dynamically to:
1. **Household Demographics**: Automatically detects vulnerable dependents (infants, school-age children, elderly grandparents).
2. **Commute Mode & Exposure**: Tailors advice for open two-wheelers/auto-rickshaws vs closed-cabin cars vs metro transit.
3. **Indoor Infrastructure**: Evaluates room count, natural ventilation habits, and presence of true HEPA filtration vs natural phytoremediation (air-purifying indoor plants: Areca Palm, Snake Plant, Spider Plant).
4. **Occupational Environment**: Adapts recommendations for outdoor field professionals vs office commuters vs work-from-home knowledge workers.

---

## 5. Architectural Reliability: Zero Hallucination Guarantee

To ensure citizen safety during hazardous smog crises, PavitraAir enforces a **Dual AI + Deterministic Fallback Architecture**:
- **Primary AI Synthesizer**: Google Gemini 2.5 Flash / Flash Lite generates contextually nuanced, empathetic natural language guidance.
- **100% Deterministic Fallback Engines**: If external API quotas are exhausted, network connectivity fails, or latency exceeds safety limits, local deterministic mathematical engines immediately compute identical schema-compliant plans based on verified environmental and emissions algorithms.
- **Offline PWA Resilience**: The Service Worker and Web App Manifest cache offline emergency protocols so users retain access to lifesaving indoor sealing and N95 guidance even during grid outages.
