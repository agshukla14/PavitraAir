import logging
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ..models.user import User, LifestylePreference
from ..models.impact import SustainabilityActionLog
from ..schemas.impact import (
    EmissionFactorItem,
    ModeComparisonItem,
    UserBaselineFootprint,
    SustainabilityActionLogSchema,
    ImpactSummaryResponse,
    LogActionRequest,
)

logger = logging.getLogger("pavitraair.impact")

# ============================================================================
# Transparent Emission Factor Constants (kg CO2e per passenger-kilometer)
# Derived from Central Electricity Authority (CEA) CO2 Baseline Database (v19),
# IPCC Guidelines for National Greenhouse Gas Inventories, and India GHG Program.
# ============================================================================

EMISSION_FACTOR_METRICS: Dict[str, Dict[str, Any]] = {
    "petrol_car": {
        "display_name": "Petrol Car (Single Occupant)",
        "category": "private_motor",
        "factor": 0.170,
        "description": "Average internal combustion petrol passenger vehicle (~14 km/L fuel efficiency, single occupant).",
    },
    "diesel_car": {
        "display_name": "Diesel Car (Single Occupant)",
        "category": "private_motor",
        "factor": 0.171,
        "description": "Average diesel passenger car (~17 km/L, accounting for higher diesel carbon intensity per liter).",
    },
    "two_wheeler": {
        "display_name": "Two-Wheeler (Motorcycle / Scooter)",
        "category": "private_motor",
        "factor": 0.055,
        "description": "Average 100–150cc four-stroke motorcycle/scooter (~45 km/L fuel efficiency, single rider).",
    },
    "carpool": {
        "display_name": "Carpool (2+ Passengers)",
        "category": "shared_electric",
        "factor": 0.085,
        "description": "Shared private passenger car split evenly across 2 commuting passengers.",
    },
    "electric_vehicle": {
        "display_name": "Electric Vehicle (EV)",
        "category": "shared_electric",
        "factor": 0.045,
        "description": "Battery electric passenger vehicle charged via the Indian regional electricity grid mix (~0.71 kg CO2/kWh).",
    },
    "diesel_bus": {
        "display_name": "Public Transit Bus",
        "category": "public_transit",
        "factor": 0.035,
        "description": "Urban compressed natural gas (CNG) or diesel bus with average peak occupancy of 40 passengers.",
    },
    "metro_rail": {
        "display_name": "Metro / Electric Rapid Transit",
        "category": "public_transit",
        "factor": 0.015,
        "description": "High-efficiency electric mass rapid transit powered through regenerative braking and central grid power.",
    },
    "cycling": {
        "display_name": "Bicycle / Active Mobility",
        "category": "active_mobility",
        "factor": 0.000,
        "description": "Human-powered zero-emission active mobility with zero operational tailpipe emissions.",
    },
    "walking": {
        "display_name": "Walking / Pedestrian",
        "category": "active_mobility",
        "factor": 0.000,
        "description": "Zero-emission pedestrian transit with zero operational tailpipe greenhouse gas emissions.",
    },
    "remote_work": {
        "display_name": "Work from Home / Avoided Commute",
        "category": "active_mobility",
        "factor": 0.000,
        "description": "100% elimination of vehicular commute transit through telecommuting.",
    },
}

METHODOLOGY_DISCLOSURE = (
    "Calculation Methodology: Tailpipe and lifecycle emissions are modeled in kilograms of CO₂ equivalent per passenger-kilometer (kg CO₂e/p-km). "
    "Constants are calibrated to Indian urban fleet conditions referencing the Central Electricity Authority (CEA) CO₂ Baseline Database for the Indian Power Sector (v19, ~0.71 kg CO₂/kWh), "
    "IPCC Mobile Combustion fuel emission factors (petrol: 2.31 kg CO₂/L; diesel: 2.68 kg CO₂/L), and India GHG Program transport averages. "
    "Tree-absorption equivalence illustrates the benchmark that one urban tree seedling grown for 10 years sequester approximately 21.77 kg of CO₂ over that decade (US EPA Greenhouse Gas Equivalencies benchmark)."
)

SCIENTIFIC_DISTINCTION_NOTE = (
    "Critical Scientific Distinction: Greenhouse gas emissions (CO₂e) measure global planetary warming impact, whereas particulate matter (PM2.5 / PM10) "
    "and US AQI measure localized respirable toxic air pollution that causes immediate respiratory, endothelial, and cardiovascular strain. "
    "While switching from a private car to active cycling or walking drastically eliminates greenhouse gas emissions, users must still monitor live outdoor AQI: "
    "during high particulate smog days (AQI > 100), outdoor active exercise increases particulate inhalation volume 4-fold. "
    "PavitraAir empowers sustainable living while safeguarding personal lung biology."
)


def parse_user_commute(lifestyle: Optional[LifestylePreference]) -> Tuple[str, float]:
    """
    Parses user's saved lifestyle profile into a baseline mode key and one-way commute distance in km.
    """
    if not lifestyle:
        return "petrol_car", 7.5

    trans = (lifestyle.transportation_method or "").lower()
    if any(k in trans for k in ["two-wheeler", "two wheeler", "bike", "motorcycle", "scooter"]):
        baseline_mode = "two_wheeler"
    elif any(k in trans for k in ["diesel", "suv"]):
        baseline_mode = "diesel_car"
    elif any(k in trans for k in ["metro", "train", "rail"]):
        baseline_mode = "metro_rail"
    elif any(k in trans for k in ["bus", "public transit", "transit"]):
        baseline_mode = "diesel_bus"
    elif any(k in trans for k in ["walk", "pedestrian"]):
        baseline_mode = "walking"
    elif any(k in trans for k in ["cycle", "bicycle"]):
        baseline_mode = "cycling"
    elif any(k in trans for k in ["electric", "ev"]):
        baseline_mode = "electric_vehicle"
    elif any(k in trans for k in ["carpool", "share"]):
        baseline_mode = "carpool"
    else:
        baseline_mode = "petrol_car"

    dist_str = (lifestyle.commute_distance or "").lower()
    if "below 5" in dist_str or "< 5" in dist_str:
        one_way_km = 3.5
    elif "5–10" in dist_str or "5-10" in dist_str:
        one_way_km = 7.5
    elif "10–20" in dist_str or "10-20" in dist_str or "10-15" in dist_str:
        one_way_km = 15.0
    elif "above 20" in dist_str or "> 20" in dist_str:
        one_way_km = 25.0
    else:
        one_way_km = 7.5

    return baseline_mode, one_way_km


def calculate_co2_saved(baseline_mode: str, switched_mode: str, distance_km: float) -> float:
    """
    Computes deterministic CO2 saved in kilograms:
    (baseline_factor - switched_factor) * distance_km
    """
    base_data = EMISSION_FACTOR_METRICS.get(baseline_mode, EMISSION_FACTOR_METRICS["petrol_car"])
    switch_data = EMISSION_FACTOR_METRICS.get(switched_mode, EMISSION_FACTOR_METRICS["metro_rail"])

    base_factor = base_data["factor"]
    switch_factor = switch_data["factor"]

    saved = (base_factor - switch_factor) * distance_km
    return max(0.0, round(saved, 3))


class ImpactEngine:
    """
    Environmental impact calculator engine.
    Computes user baseline footprint, alternative mode comparisons, cumulative logged savings,
    and handles action logging with scientific transparency.
    """

    def get_emission_factors(self) -> List[EmissionFactorItem]:
        items: List[EmissionFactorItem] = []
        for key, data in EMISSION_FACTOR_METRICS.items():
            items.append(
                EmissionFactorItem(
                    mode_key=key,
                    display_name=data["display_name"],
                    factor_kg_co2_per_km=data["factor"],
                    description=data["description"],
                )
            )
        return items

    def get_user_summary(self, user: User, db: Session) -> ImpactSummaryResponse:
        lifestyle = user.lifestyle
        baseline_mode, one_way_km = parse_user_commute(lifestyle)

        # Baseline calculations (5 days per week, return trip = 2x one-way)
        weekly_km = one_way_km * 2 * 5.0
        base_factor = EMISSION_FACTOR_METRICS[baseline_mode]["factor"]
        weekly_co2_kg = round(weekly_km * base_factor, 2)
        monthly_co2_kg = round(weekly_co2_kg * 4.33, 2)
        annual_co2_kg = round(weekly_co2_kg * 52.0, 2)

        baseline = UserBaselineFootprint(
            baseline_mode=baseline_mode,
            baseline_display_name=EMISSION_FACTOR_METRICS[baseline_mode]["display_name"],
            one_way_km=one_way_km,
            weekly_km=weekly_km,
            weekly_co2_kg=weekly_co2_kg,
            monthly_co2_kg=monthly_co2_kg,
            annual_co2_kg=annual_co2_kg,
        )

        # Mode comparisons across all standard modes for user's weekly commute distance
        mode_comparisons: List[ModeComparisonItem] = []
        display_modes = [
            "petrol_car",
            "two_wheeler",
            "carpool",
            "electric_vehicle",
            "diesel_bus",
            "metro_rail",
            "cycling",
        ]

        for m_key in display_modes:
            m_data = EMISSION_FACTOR_METRICS[m_key]
            m_factor = m_data["factor"]
            m_weekly = round(weekly_km * m_factor, 2)
            m_annual = round(weekly_km * 52.0 * m_factor, 2)
            potential_savings = max(0.0, round(annual_co2_kg - m_annual, 2))

            mode_comparisons.append(
                ModeComparisonItem(
                    mode_key=m_key,
                    display_name=m_data["display_name"],
                    category=m_data["category"],
                    factor_kg_co2_per_km=m_factor,
                    weekly_co2_kg=m_weekly,
                    annual_co2_kg=m_annual,
                    potential_annual_savings_kg=potential_savings,
                    is_user_baseline=(m_key == baseline_mode),
                )
            )

        # Cumulative logged action stats
        user_logs = (
            db.query(SustainabilityActionLog)
            .filter(SustainabilityActionLog.user_id == user.id)
            .order_by(SustainabilityActionLog.logged_at.desc())
            .all()
        )

        total_saved = sum(l.co2_saved_kg for l in user_logs)
        total_dist = sum(l.distance_km for l in user_logs)
        total_actions = len(user_logs)
        # Tree equivalent: ~21.77 kg CO2 / tree seedling / 10-year growth
        tree_equiv = round(total_saved / 21.77, 1)

        recent_logs_schema = [
            SustainabilityActionLogSchema.model_validate(l) for l in user_logs[:20]
        ]

        return ImpactSummaryResponse(
            baseline=baseline,
            mode_comparisons=mode_comparisons,
            total_co2_saved_kg=round(total_saved, 2),
            total_distance_km=round(total_dist, 1),
            total_actions_logged=total_actions,
            tree_seedlings_equivalent=tree_equiv,
            recent_logs=recent_logs_schema,
            methodology_disclosure=METHODOLOGY_DISCLOSURE,
            scientific_distinction_note=SCIENTIFIC_DISTINCTION_NOTE,
        )

    def log_action(self, user: User, db: Session, payload: LogActionRequest) -> SustainabilityActionLogSchema:
        base_mode = payload.baseline_mode.lower().strip()
        switch_mode = payload.switched_mode.lower().strip()

        if base_mode not in EMISSION_FACTOR_METRICS:
            base_mode = "petrol_car"
        if switch_mode not in EMISSION_FACTOR_METRICS:
            switch_mode = "metro_rail"

        co2_saved = calculate_co2_saved(base_mode, switch_mode, payload.distance_km)

        base_name = EMISSION_FACTOR_METRICS[base_mode]["display_name"].split(" (")[0]
        switch_name = EMISSION_FACTOR_METRICS[switch_mode]["display_name"].split(" (")[0]
        title = payload.title or f"Switched from {base_name} to {switch_name} ({payload.distance_km} km)"

        log_entry = SustainabilityActionLog(
            user_id=user.id,
            action_type=payload.action_type or "commute_switch",
            title=title,
            baseline_mode=base_mode,
            switched_mode=switch_mode,
            distance_km=payload.distance_km,
            co2_saved_kg=co2_saved,
            note=payload.note,
            logged_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc),
        )
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)

        return SustainabilityActionLogSchema.model_validate(log_entry)

    def delete_action(self, user: User, db: Session, log_id: int) -> bool:
        log_entry = (
            db.query(SustainabilityActionLog)
            .filter(
                SustainabilityActionLog.id == log_id,
                SustainabilityActionLog.user_id == user.id,
            )
            .first()
        )
        if not log_entry:
            raise ValueError(f"Action log entry {log_id} not found or access denied.")

        db.delete(log_entry)
        db.commit()
        return True
