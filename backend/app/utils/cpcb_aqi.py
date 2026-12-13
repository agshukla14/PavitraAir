"""
Indian National Air Quality Index (NAQI) / Central Pollution Control Board (CPCB) Engine.
Calculates official Indian CPCB AQI sub-indices and categories according to
Ministry of Environment, Forest and Climate Change (MoEFCC) standards.
"""

from typing import Any

# CPCB Breakpoints: (C_low, C_high, I_low, I_high)
CPCB_PM25_BREAKPOINTS = [
    (0.0, 30.0, 0, 50),
    (31.0, 60.0, 51, 100),
    (61.0, 90.0, 101, 200),
    (91.0, 120.0, 201, 300),
    (121.0, 250.0, 301, 400),
    (250.1, 500.0, 401, 500),
]

CPCB_PM10_BREAKPOINTS = [
    (0.0, 50.0, 0, 50),
    (51.0, 100.0, 51, 100),
    (101.0, 250.0, 101, 200),
    (251.0, 350.0, 201, 300),
    (351.0, 430.0, 301, 400),
    (430.1, 500.0, 401, 500),
]


def _calc_sub_index(conc: float, breakpoints) -> int | None:
    if conc < 0:
        return None
    for c_low, c_high, i_low, i_high in breakpoints:
        if conc <= c_high:
            sub = ((i_high - i_low) / max(1e-6, c_high - c_low)) * (conc - c_low) + i_low
            return int(round(max(0, min(500, sub))))
    # Beyond highest breakpoint (severe+)
    return 500


def calculate_cpcb_aqi(pm25: float | None = None, pm10: float | None = None) -> dict[str, Any]:
    """
    Computes Indian CPCB National AQI from PM2.5 and PM10 concentrations (µg/m³).
    Returns official CPCB AQI value, category, hex color, and public health impact statement.
    """
    sub_pm25 = _calc_sub_index(pm25, CPCB_PM25_BREAKPOINTS) if pm25 is not None else None
    sub_pm10 = _calc_sub_index(pm10, CPCB_PM10_BREAKPOINTS) if pm10 is not None else None

    sub_indices = [s for s in [sub_pm25, sub_pm10] if s is not None]
    if not sub_indices:
        return {
            "cpcb_aqi": None,
            "category": "Data Unavailable",
            "color": "#94a3b8",
            "health_statement": "Insufficient concentration telemetry to compute CPCB AQI.",
            "prominent_pollutant": None,
        }

    cpcb_val = max(sub_indices)
    prominent = "PM2.5" if sub_pm25 == cpcb_val else "PM10"

    if cpcb_val <= 50:
        category = "Good"
        color = "#10b981"  # Emerald
        health_statement = "Minimal impact. Clean air."
    elif cpcb_val <= 100:
        category = "Satisfactory"
        color = "#84cc16"  # Lime
        health_statement = "Minor breathing discomfort to sensitive people."
    elif cpcb_val <= 200:
        category = "Moderate"
        color = "#eab308"  # Yellow
        health_statement = "Breathing discomfort to people with lungs, asthma, and heart diseases."
    elif cpcb_val <= 300:
        category = "Poor"
        color = "#f97316"  # Orange
        health_statement = "Breathing discomfort to most people on prolonged exposure."
    elif cpcb_val <= 400:
        category = "Very Poor"
        color = "#ef4444"  # Red
        health_statement = "Respiratory illness on prolonged exposure."
    else:
        category = "Severe"
        color = "#881337"  # Rose dark / maroon
        health_statement = "Affects healthy people and seriously impacts those with existing conditions."

    return {
        "cpcb_aqi": cpcb_val,
        "category": category,
        "color": color,
        "health_statement": health_statement,
        "prominent_pollutant": prominent,
        "sub_indices": {
            "pm25": sub_pm25,
            "pm10": sub_pm10,
        },
    }


def get_caqm_grap_stage(aqi: int | None) -> dict[str, Any]:
    """
    Maps Indian CPCB AQI (or evaluated AQI) to official Commission for Air Quality
    Management (CAQM) Graded Response Action Plan (GRAP) stages I-IV.
    Enacted across Delhi-NCR and the Indo-Gangetic Plain under MoEFCC directives.
    """
    if aqi is None:
        return {
            "stage": 0,
            "stage_name": "None",
            "category": "Unavailable",
            "is_active": False,
            "title": "GRAP Inactive",
            "summary": "AQI telemetry unavailable to evaluate CAQM GRAP stages.",
            "key_restrictions": [],
            "advisory_for_citizens": [],
        }

    if aqi <= 200:
        return {
            "stage": 0,
            "stage_name": "None",
            "category": "Moderate",
            "is_active": False,
            "title": "Baseline Air Quality (No GRAP Active)",
            "summary": "Ambient AQI is within baseline limits (< 201). Standard civic guidelines apply.",
            "key_restrictions": [],
            "advisory_for_citizens": ["Maintain regular vehicle emission checks and avoid open biomass disposal."],
        }
    elif aqi <= 300:
        return {
            "stage": 1,
            "stage_name": "Stage I",
            "category": "Poor",
            "is_active": True,
            "title": "CAQM GRAP Stage I Active (AQI 201–300: Poor)",
            "summary": "Curbs on dust emissions, mechanized road sweeping, and ban on open biomass/garbage burning.",
            "key_restrictions": [
                "Strict dust suppression at construction and demolition sites (>500 sq.m)",
                "Prohibition of open burning of municipal solid waste and biomass",
                "Periodic deployment of anti-smog guns and mechanized sweeping on high-density roads",
            ],
            "advisory_for_citizens": [
                "Turn off vehicle ignition at red lights (Red Light On, Gaadi Off).",
                "Ensure updated Pollution Under Control (PUC) certification.",
                "Avoid burning waste or dry leaves for localized heating.",
            ],
        }
    elif aqi <= 400:
        return {
            "stage": 2,
            "stage_name": "Stage II",
            "category": "Very Poor",
            "is_active": True,
            "title": "CAQM GRAP Stage II Active (AQI 301–400: Very Poor)",
            "summary": "Restrictions on diesel generators, parking fee escalation to discourage private transit, and intensified metro frequency.",
            "key_restrictions": [
                "Prohibition on diesel generator sets (except essential hospital/emergency services)",
                "Escalation of municipal parking fees to discourage private vehicle use",
                "Enhanced service frequency for Delhi Metro and CNG/electric feeder buses",
                "Uninterrupted domestic power supply to curb localized diesel generation",
            ],
            "advisory_for_citizens": [
                "Shift daily commute to metro or public bus transit.",
                "Avoid personal diesel car trips where electric/metro alternatives exist.",
                "Minimize outdoor morning exertion and use HEPA filtration indoors.",
            ],
        }
    elif aqi <= 450:
        return {
            "stage": 3,
            "stage_name": "Stage III",
            "category": "Severe",
            "is_active": True,
            "title": "CAQM GRAP Stage III Active (AQI 401–450: Severe)",
            "summary": "Strict ban on BS-III Petrol & BS-IV Diesel LMVs, cessation of non-essential construction, and hybrid classes for primary schools.",
            "key_restrictions": [
                "Mandatory prohibition on plying of BS-III Petrol and BS-IV Diesel 4-wheelers (LMVs)",
                "Complete cessation of non-essential construction, demolition, and earthwork",
                "Closure of stone crushers and mining operations across the region",
                "Hybrid/online learning mode recommended for primary schools (Classes Pre-School to V)",
            ],
            "advisory_for_citizens": [
                "Do NOT operate BS-III petrol or BS-IV diesel vehicles (statutory fines enforced).",
                "Vulnerable groups (children, elderly, asthmatics) should stay strictly indoors.",
                "Wear an authenticated N95/N99 respirator for all essential transit.",
            ],
        }
    else:
        return {
            "stage": 4,
            "stage_name": "Stage IV",
            "category": "Severe+",
            "is_active": True,
            "title": "CAQM GRAP Stage IV Active (AQI > 450: Severe+ / Emergency)",
            "summary": "Emergency response: ban on commercial diesel trucks, 50% work-from-home mandate, and school closures.",
            "key_restrictions": [
                "Prohibition on entry of commercial diesel trucks into Delhi-NCR (essential commodities exempted)",
                "Halt on construction for linear public projects (highways, flyovers, power lines)",
                "Mandatory 50% Work-From-Home (WFH) capacity for government and private offices",
                "Closure of physical classes for all school grades except Board exam classes",
            ],
            "advisory_for_citizens": [
                "Emergency health alert: Entire population at risk of acute respiratory distress.",
                "Strict work-from-home compliance; do not venture outside unless critically necessary.",
                "Run HEPA purifiers continuously in sealed rooms with window edges taped/sealed.",
            ],
        }


def compute_diurnal_smog_windows(hourly_telemetry: list[dict[str, Any]] | None) -> dict[str, Any]:
    """
    Computes diurnal smog risk time windows based on atmospheric boundary layer dynamics
    and ground thermal radiation inversions prevalent in urban winter smog episodes.
    """
    # Parse telemetry by hour if available
    morning_aqis: list[float] = []
    midday_aqis: list[float] = []
    evening_aqis: list[float] = []
    night_aqis: list[float] = []

    if hourly_telemetry:
        for pt in hourly_telemetry:
            t_str = pt.get("time", "")
            aqi_val = pt.get("us_aqi") or pt.get("pm25")
            if aqi_val is None:
                continue
            try:
                # Expecting format 'YYYY-MM-DDTHH:MM' or similar
                if "T" in t_str:
                    hour = int(t_str.split("T")[1].split(":")[0])
                else:
                    hour = int(t_str.split(":")[0])
            except (ValueError, IndexError):
                continue

            if 6 <= hour < 10:
                morning_aqis.append(float(aqi_val))
            elif 12 <= hour < 16:
                midday_aqis.append(float(aqi_val))
            elif 18 <= hour < 22:
                evening_aqis.append(float(aqi_val))
            else:
                night_aqis.append(float(aqi_val))

    def _avg(vals: list[float]) -> float | None:
        return round(sum(vals) / len(vals), 1) if vals else None

    return {
        "morning_inversion_window": {
            "window": "06:00 – 10:00",
            "risk_level": "Severe",
            "phenomenon": "Radiation Ground Inversion",
            "avg_metric": _avg(morning_aqis),
            "description": "Overnight radiative surface cooling creates a shallow planetary boundary layer (50–150m), trapping particulates near ground level. Avoid outdoor running, cycling, or morning walks.",
        },
        "safest_exercise_window": {
            "window": "12:00 – 16:00",
            "risk_level": "Lowest Relative",
            "phenomenon": "Solar Convective Mixing",
            "avg_metric": _avg(midday_aqis),
            "description": "Solar thermal heating expands the planetary boundary layer (800–1200m), diluting particulate concentrations. Optimal window for brief essential outdoor tasks or rapid room ventilation if ambient AQI permits.",
        },
        "evening_peak_window": {
            "window": "18:00 – 22:00",
            "risk_level": "Very High",
            "phenomenon": "Boundary Layer Collapse & Rush Hour",
            "avg_metric": _avg(evening_aqis),
            "description": "Evening commuter traffic combined with rapid nocturnal boundary layer collapse causes secondary pollutant surge. Keep windows sealed and avoid unmasked transit.",
        },
        "school_commute_advisory": {
            "window": "07:00 – 09:00",
            "risk_level": "Severe Risk for Children",
            "phenomenon": "Morning Particulate Trap Exposure",
            "avg_metric": _avg([v for v in morning_aqis if v is not None]),
            "description": "Coincides with the morning thermal inversion trough. Children have higher minute ventilation per kg of body weight. Ensure tight-fitting child-grade N95 masks or closed-cabin transit.",
        },
    }
