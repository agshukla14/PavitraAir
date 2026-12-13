from typing import Any

from app.schemas.simulator import AssumptionItem, ScenarioPreset
from app.utils.constants import TREE_SEEDLING_KG_CO2_10YR

COST_PER_KM_INR: dict[str, dict[str, Any]] = {
    "petrol_car": {
        "cost_inr": 7.14,
        "description": "Petrol car at ₹100.0/L and ~14 km/L city fuel economy (single driver).",
    },
    "diesel_car": {
        "cost_inr": 5.29,
        "description": "Diesel car at ₹90.0/L and ~17 km/L city mileage (single driver).",
    },
    "two_wheeler": {
        "cost_inr": 2.22,
        "description": "Motorcycle/scooter at ₹100.0/L and ~45 km/L efficiency (single rider).",
    },
    "carpool": {
        "cost_inr": 3.57,
        "description": "Petrol car operating expenses shared evenly between 2 commuters.",
    },
    "electric_vehicle": {
        "cost_inr": 1.12,
        "description": "EV charged at ₹8.0/kWh domestic blend tariff with 0.14 kWh/km consumption.",
    },
    "diesel_bus": {
        "cost_inr": 1.20,
        "description": "Average municipal bus fare (~₹15 per 12 km trip).",
    },
    "metro_rail": {
        "cost_inr": 2.50,
        "description": "Average rapid transit metro fare with smartcard (~₹30–35 per 12–15 km trip).",
    },
    "cycling": {
        "cost_inr": 0.00,
        "description": "Zero direct operational fuel or ticket cost for pedal bicycle.",
    },
    "walking": {
        "cost_inr": 0.00,
        "description": "Zero direct operational fuel or ticket cost for pedestrian transit.",
    },
}

SIMULATOR_PRESETS: list[ScenarioPreset] = [
    ScenarioPreset(
        id="preset_metro",
        title="Switch Commute to Metro",
        description="Shift daily transit from private vehicle to rapid electric rail transit.",
        target_mode="metro_rail",
        wfh_days_per_week=0,
        peak_traffic_avoidance=False,
        badge="Top Clean Transit",
    ),
    ScenarioPreset(
        id="preset_wfh_2days",
        title="2 Days/Week Remote Work",
        description="Eliminate 40% of weekly vehicular commute via hybrid remote working.",
        target_mode="same_as_baseline",
        wfh_days_per_week=2,
        peak_traffic_avoidance=False,
        badge="Zero Commute Days",
    ),
    ScenarioPreset(
        id="preset_carpool",
        title="Carpool with Colleague",
        description="Share a private vehicle with another commuter to split fuel and emissions by 50%.",
        target_mode="carpool",
        wfh_days_per_week=0,
        peak_traffic_avoidance=False,
        badge="Shared Mobility",
    ),
    ScenarioPreset(
        id="preset_cycling",
        title="Active Cycling (Short Trips)",
        description="Replace short motor trips with zero-emission active cycling during acceptable AQI.",
        target_mode="cycling",
        wfh_days_per_week=0,
        peak_traffic_avoidance=True,
        badge="Zero Tailpipe",
    ),
    ScenarioPreset(
        id="preset_ev_shift",
        title="Transition to Electric Vehicle",
        description="Switch to battery electric vehicle (EV) powered by regional grid electricity.",
        target_mode="electric_vehicle",
        wfh_days_per_week=0,
        peak_traffic_avoidance=True,
        badge="Electric Mobility",
    ),
]

ASSUMPTIONS_DOCUMENTATION: list[AssumptionItem] = [
    AssumptionItem(
        parameter="Petrol Fuel Price",
        value="100.00",
        unit="₹ / Liter",
        basis="Representative average retail price in Delhi, Ahmedabad, and major Indian Tier-1 cities.",
    ),
    AssumptionItem(
        parameter="Diesel Fuel Price",
        value="90.00",
        unit="₹ / Liter",
        basis="Representative average retail price for automotive diesel across urban India.",
    ),
    AssumptionItem(
        parameter="Electricity Tariff (EV)",
        value="8.00",
        unit="₹ / kWh",
        basis="Blended domestic residential tier-2 tariff including standard fixed surcharges.",
    ),
    AssumptionItem(
        parameter="Petrol Car Mileage",
        value="14.0",
        unit="km / L",
        basis="Urban stop-and-go driving conditions for standard 1.2L–1.5L passenger car.",
    ),
    AssumptionItem(
        parameter="Two-Wheeler Mileage",
        value="45.0",
        unit="km / L",
        basis="Real-world urban fuel economy for 100–125cc commuter scooter or motorcycle.",
    ),
    AssumptionItem(
        parameter="Annual Working Weeks",
        value="48",
        unit="weeks / year",
        basis="52 calendar weeks minus 4 weeks allocated for public holidays and annual leave.",
    ),
    AssumptionItem(
        parameter="Tree Absorption Benchmark",
        value=f"{TREE_SEEDLING_KG_CO2_10YR:.1f}",
        unit="kg CO₂ / tree",
        basis="US EPA Greenhouse Gas Equivalencies standard for an urban tree seedling grown for 10 years.",
    ),
    AssumptionItem(
        parameter="Grid Carbon Intensity",
        value="0.716",
        unit="kg CO₂ / kWh",
        basis="Central Electricity Authority (CEA) CO₂ Baseline Database for the Indian Power Sector (User Guide v19.0, 0.716 kg CO₂/kWh).",
    ),
]

UNCERTAINTY_METHODOLOGY_NOTES = (
    "Methodology & Uncertainty Disclosure: The PavitraAir What-If Simulator combines empirical CEA/IPCC emission "
    "factors with localized operational cost benchmarks. True real-world figures may fluctuate due to retail fuel "
    "price revisions, personal driving style, AC usage, traffic congestion idling penalties, and municipal transit fare "
    "revisions. Cost computations represent variable direct operating expenses (fuel, electricity, fares) and omit "
    "fixed vehicle ownership costs such as depreciation, insurance, parking, and tolls."
)
