# Methodology & Environmental Models

PavitraAir pairs live atmospheric telemetry with deterministic climate and environmental health formulas so calculations remain reproducible and auditable even when generative AI is unavailable.

---

## 1. Air Quality Indices (US EPA & Indian CPCB NAQI)

- **US EPA AQI**: Computed from hourly $\text{PM}_{2.5}$ and $\text{PM}_{10}$ readings fetched from the Open-Meteo Air Quality API, with category breakpoints matching US EPA 0–500 bands (`Good`, `Moderate`, `Unhealthy for Sensitive Groups`, `Unhealthy`, `Very Unhealthy`, `Hazardous`).
- **Indian CPCB NAQI** (`backend/app/utils/cpcb_aqi.py`): Implements Ministry of Environment, Forest and Climate Change (MoEFCC) / Central Pollution Control Board (CPCB) piecewise linear sub-indices for $\text{PM}_{2.5}$ (`0–30`, `31–60`, `61–90`, `91–120`, `121–250`, `250.1–500` $\mu\text{g/m}^3$) and $\text{PM}_{10}$ (`0–50`, `51–100`, `101–250`, `251–350`, `351–430`, `430.1–500` $\mu\text{g/m}^3$).
- **CAQM GRAP Stages**: Maps severe winter air-quality episodes to statutory Graded Response Action Plan stages (Stages I–IV under the Commission for Air Quality Management Act 29 of 2021).

---

## 2. Transportation Emission Factors (IPCC & CEA Baseline)

Personal carbon savings in the **Impact Tracker** and **What-If Simulator** are calculated using IPCC emission accounting principles and the Central Electricity Authority (CEA) India baseline grid intensity ($0.716\,\text{kg CO}_2\text{e/kWh}$) paired with BEE/ARAI vehicle efficiency standards:

| Mode Key | Display Name | Factor (kg CO2e/km) | Category | Description |
| :--- | :--- | :--- | :--- | :--- |
| `petrol_car` | Petrol Car (Single Occupant) | 0.170 | `private_motor` | Average internal combustion petrol passenger vehicle (~14 km/L fuel efficiency, single occupant). |
| `diesel_car` | Diesel Car (Single Occupant) | 0.171 | `private_motor` | Average diesel passenger car (~17 km/L, accounting for higher diesel carbon intensity per liter). |
| `two_wheeler` | Two-Wheeler (Motorcycle / Scooter) | 0.055 | `private_motor` | Average 100–150cc four-stroke motorcycle/scooter (~45 km/L fuel efficiency, single rider). |
| `carpool` | Carpool (2+ Passengers) | 0.085 | `shared_electric` | Shared private passenger car split evenly across 2 commuting passengers. |
| `electric_two_wheeler` | Electric Two-Wheeler (e-2W) | 0.021 | `shared_electric` | BEE/ARAI AIS-039 standard ($0.030\,\text{kWh/km} \times 0.716\,\text{kg CO}_2\text{/kWh}$ CEA grid intensity). |
| `electric_vehicle` | Electric Vehicle (EV Composite) | 0.053 | `shared_electric` | Battery electric passenger vehicle via Indian regional electricity grid mix ($0.716\,\text{kg CO}_2\text{/kWh} \times \sim 0.074\,\text{kWh/km}$). |
| `electric_car` | Electric Car (e-Car) | 0.086 | `shared_electric` | Small electric passenger vehicle ($0.120\,\text{kWh/km}$ BEE/MIDC $\times 0.716\,\text{kg CO}_2\text{/kWh}$). |
| `diesel_bus` | Public Transit Bus | 0.035 | `public_transit` | Urban compressed natural gas (CNG) or diesel bus at average peak occupancy of 40 passengers. |
| `metro_rail` | Metro / Electric Rapid Transit | 0.015 | `public_transit` | Electric mass rapid transit with regenerative braking and central grid power. |
| `cycling` | Bicycle / Active Mobility | 0.000 | `active_mobility` | Human-powered zero-emission active mobility with zero tailpipe emissions. |
| `walking` | Walking / Pedestrian | 0.000 | `active_mobility` | Zero-emission pedestrian transit with zero tailpipe greenhouse gas emissions. |
| `remote_work` | Work from Home / Avoided Commute | 0.000 | `active_mobility` | Elimination of vehicular commute transit through telecommuting. |

> **Scientific Distinction Notice:** Personal $\text{CO}_2\text{e}$ emission reductions represent long-term greenhouse gas mitigation; acute winter smog health risk is governed primarily by immediate local $\text{PM}_{2.5}/\text{PM}_{10}$ concentrations and inhalation duration.

---

## 3. Indoor Purification & Diurnal Modeling

- **Room CADR Sizing**: Estimates required Clean Air Delivery Rate ($\text{m}^3\text{/h}$) from floor area and ceiling height using $5\times$ Air Changes per Hour (ACH) targets during severe winter smog episodes.
- **Diurnal Smog Windows**: Models typical Indo-Gangetic winter boundary-layer cycles: morning radiation inversion trap (`06:00–10:00`), daytime convective dispersal window (`12:00–16:00`), and evening boundary-layer collapse (`18:00–22:00`).
