"""
Single Source of Truth Constants for Environmental Impact & Carbon Equivalence.
Derived from Central Electricity Authority (CEA) Baseline Database (v19),
IPCC Guidelines for National Greenhouse Gas Inventories, India GHG Program,
and US EPA Greenhouse Gas Equivalencies standards.
"""

from typing import Any

# ============================================================================
# 1. Tree Seedling Carbon Sequestration Factor
# ============================================================================
# Source: US EPA Greenhouse Gas Equivalencies Calculator benchmark:
# 0.060 metric tons CO2 = 60.0 kg CO2 per urban tree seedling grown for 10 years.
TREE_SEEDLING_KG_CO2_10YR: float = 60.0

TREE_SEEDLING_DISCLAIMER: str = (
    "1 tree seedling equivalent ≈ 60.0 kg CO₂ sequestered over 10 years of growth (US EPA GHG Equivalencies)"
)

# ============================================================================
# 2. Grid Emission Intensity & Electric Vehicle (EV) Factor Derivation
# ============================================================================
# Central Electricity Authority (CEA) Baseline Database for Indian Power Sector (User Guide v19.0, Dec 2023):
# National operating margin grid emission factor: 0.716 kg CO2/kWh.
# Document Deep Link: https://cea.nic.in/wp-content/uploads/baseline/2023/12/User_Guide_ver19.pdf
CEA_GRID_EMISSION_FACTOR_KG_KWH: float = 0.716

# Per-Class EV Energy Intensities & Derived Emission Factors:
# Standards Reference: Bureau of Energy Efficiency (BEE) Standards & Labeling Programme / ARAI AIS-039
# Document Deep Link: https://beeindia.gov.in/en/programmes/electric-vehicles

# 1. Electric Two-Wheeler (e-2W): 0.030 kWh/km (BEE/ARAI AIS-039 test cycle)
# Formula: 0.716 kg CO2/kWh * 0.030 kWh/km = 0.02148 kg CO2/km
EV_2W_EFFICIENCY_KWH_PER_KM: float = 0.030
EV_2W_EMISSION_FACTOR_KG_PER_KM: float = round(
    CEA_GRID_EMISSION_FACTOR_KG_KWH * EV_2W_EFFICIENCY_KWH_PER_KM, 3
)  # 0.021

# 2. Electric Three-Wheeler (e-3W / e-Rickshaw): 0.065 kWh/km (BEE standard urban drive cycle)
# Formula: 0.716 kg CO2/kWh * 0.065 kWh/km = 0.04654 kg CO2/km
EV_3W_EFFICIENCY_KWH_PER_KM: float = 0.065
EV_3W_EMISSION_FACTOR_KG_PER_KM: float = round(
    CEA_GRID_EMISSION_FACTOR_KG_KWH * EV_3W_EFFICIENCY_KWH_PER_KM, 3
)  # 0.047

# 3. Small Electric Passenger Car (small e-Car): 0.120 kWh/km (BEE / ARAI MIDC certified)
# Formula: 0.716 kg CO2/kWh * 0.120 kWh/km = 0.08592 kg CO2/km
EV_CAR_EFFICIENCY_KWH_PER_KM: float = 0.120
EV_CAR_EMISSION_FACTOR_KG_PER_KM: float = round(
    CEA_GRID_EMISSION_FACTOR_KG_KWH * EV_CAR_EFFICIENCY_KWH_PER_KM, 3
)  # 0.086

# 4. Urban Commuter EV Composite (blended ~0.074 kWh/km for general urban EV fleet):
# Formula: 0.716 kg CO2/kWh * 0.074022 kWh/km = 0.053 kg CO2/km
EV_EFFICIENCY_KWH_PER_KM: float = 0.074022
EV_EMISSION_FACTOR_KG_PER_KM: float = round(CEA_GRID_EMISSION_FACTOR_KG_KWH * EV_EFFICIENCY_KWH_PER_KM, 3)  # 0.053

# ============================================================================
# 3. Transparent Emission Factor Constants (kg CO2e per passenger-kilometer)
# ============================================================================
EMISSION_FACTOR_METRICS: dict[str, dict[str, Any]] = {
    "petrol_car": {
        "display_name": "Petrol Car (Single Occupant)",
        "category": "private_motor",
        "factor": 0.170,
        "description": "Average internal combustion petrol passenger vehicle (~14 km/L fuel efficiency, single occupant).",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": True,
    },
    "diesel_car": {
        "display_name": "Diesel Car (Single Occupant)",
        "category": "private_motor",
        "factor": 0.171,
        "description": "Average diesel passenger car (~17 km/L, accounting for higher diesel carbon intensity per liter).",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": True,
    },
    "two_wheeler": {
        "display_name": "Two-Wheeler (Motorcycle / Scooter)",
        "category": "private_motor",
        "factor": 0.055,
        "description": "Average 100–150cc four-stroke motorcycle/scooter (~45 km/L fuel efficiency, single rider).",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": True,
    },
    "carpool": {
        "display_name": "Carpool (2+ Passengers)",
        "category": "shared_electric",
        "factor": 0.085,
        "description": "Shared private passenger car split evenly across 2 commuting passengers.",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": True,
    },
    "electric_vehicle": {
        "display_name": "Electric Vehicle (EV Composite)",
        "category": "shared_electric",
        "factor": EV_EMISSION_FACTOR_KG_PER_KM,  # 0.053 kg CO2/km
        "description": (
            "Battery electric passenger vehicle charged via the Indian regional electricity grid mix "
            f"({CEA_GRID_EMISSION_FACTOR_KG_KWH} kg CO2/kWh × ~0.074 kWh/km = {EV_EMISSION_FACTOR_KG_PER_KM} kg CO2/km). "
            f"Per-class factors: e-2W: {EV_2W_EMISSION_FACTOR_KG_PER_KM} kg/km (0.030 kWh/km); "
            f"e-3W: {EV_3W_EMISSION_FACTOR_KG_PER_KM} kg/km (0.065 kWh/km); "
            f"small e-Car: {EV_CAR_EMISSION_FACTOR_KG_PER_KM} kg/km (0.120 kWh/km) (CEA v19 & BEE/ARAI standards)."
        ),
        "source_url": "https://cea.nic.in/wp-content/uploads/baseline/2023/12/User_Guide_ver19.pdf",
        "is_assumption": False,
    },
    "electric_two_wheeler": {
        "display_name": "Electric Two-Wheeler (e-2W)",
        "category": "shared_electric",
        "factor": EV_2W_EMISSION_FACTOR_KG_PER_KM,  # 0.021 kg CO2/km
        "description": (
            "Battery electric scooter/motorcycle charged via Indian grid mix "
            f"({CEA_GRID_EMISSION_FACTOR_KG_KWH} kg CO2/kWh × 0.030 kWh/km BEE benchmark = {EV_2W_EMISSION_FACTOR_KG_PER_KM} kg CO2/km)."
        ),
        "source_url": "https://beeindia.gov.in/en/programmes/electric-vehicles",
        "is_assumption": False,
    },
    "electric_car": {
        "display_name": "Electric Car (e-Car)",
        "category": "shared_electric",
        "factor": EV_CAR_EMISSION_FACTOR_KG_PER_KM,  # 0.086 kg CO2/km
        "description": (
            "Small electric passenger car charged via Indian grid mix "
            f"({CEA_GRID_EMISSION_FACTOR_KG_KWH} kg CO2/kWh × 0.120 kWh/km BEE/MIDC benchmark = {EV_CAR_EMISSION_FACTOR_KG_PER_KM} kg CO2/km)."
        ),
        "source_url": "https://beeindia.gov.in/en/programmes/electric-vehicles",
        "is_assumption": False,
    },
    "diesel_bus": {
        "display_name": "Public Transit Bus",
        "category": "public_transit",
        "factor": 0.035,
        "description": "Urban compressed natural gas (CNG) or diesel bus with average peak occupancy of 40 passengers.",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": True,
    },
    "metro_rail": {
        "display_name": "Metro / Electric Rapid Transit",
        "category": "public_transit",
        "factor": 0.015,
        "description": "High-efficiency electric mass rapid transit powered through regenerative braking and central grid power.",
        "source_url": "https://cea.nic.in/wp-content/uploads/baseline/2023/12/User_Guide_ver19.pdf",
        "is_assumption": False,
    },
    "cycling": {
        "display_name": "Bicycle / Active Mobility",
        "category": "active_mobility",
        "factor": 0.000,
        "description": "Human-powered zero-emission active mobility with zero operational tailpipe emissions.",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": False,
    },
    "walking": {
        "display_name": "Walking / Pedestrian",
        "category": "active_mobility",
        "factor": 0.000,
        "description": "Zero-emission pedestrian transit with zero operational tailpipe greenhouse gas emissions.",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": False,
    },
    "remote_work": {
        "display_name": "Work from Home / Avoided Commute",
        "category": "active_mobility",
        "factor": 0.000,
        "description": "100% elimination of vehicular commute transit through telecommuting.",
        "source_url": "https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter10.pdf",
        "is_assumption": False,
    },
}
