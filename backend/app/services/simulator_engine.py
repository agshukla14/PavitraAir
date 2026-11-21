import logging
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session

from ..models.user import User, LifestylePreference, UserProfile
from ..schemas.simulator import (
    SimulatorScenarioRequest,
    CarbonOutcome,
    CostOutcome,
    ExposureOutcome,
    AssumptionItem,
    ScenarioPreset,
    SimulatorRunResponse,
    SimulatorDefaultsResponse,
)
from .impact_engine import EMISSION_FACTOR_METRICS, parse_user_commute
from .recommendation_context import collect_recommendation_context
from .gemini_provider import GeminiProvider

logger = logging.getLogger("pavitraair.simulator")

# ============================================================================
# Transparent Out-of-Pocket Cost Per Kilometer (INR ₹ / passenger-km)
# Derived from prevailing retail fuel prices, standard vehicle fuel economies,
# domestic electricity tariffs, and municipal metro/bus fare tables in Indian metros.
# ============================================================================

COST_PER_KM_INR: Dict[str, Dict[str, Any]] = {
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

SIMULATOR_PRESETS: List[ScenarioPreset] = [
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

ASSUMPTIONS_DOCUMENTATION: List[AssumptionItem] = [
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
        value="21.77",
        unit="kg CO₂ / tree",
        basis="US EPA Greenhouse Gas Equivalencies standard for an urban tree seedling grown for 10 years.",
    ),
    AssumptionItem(
        parameter="Grid Carbon Intensity",
        value="0.71",
        unit="kg CO₂ / kWh",
        basis="Central Electricity Authority (CEA) CO₂ Baseline Database for the Indian Power Sector (v19).",
    ),
]

UNCERTAINTY_METHODOLOGY_NOTES = (
    "Methodology & Uncertainty Disclosure: The PavitraAir What-If Simulator combines empirical CEA/IPCC emission "
    "factors with localized operational cost benchmarks. True real-world figures may fluctuate due to retail fuel "
    "price revisions, personal driving style, AC usage, traffic congestion idling penalties, and municipal transit fare "
    "revisions. Cost computations represent variable direct operating expenses (fuel, electricity, fares) and omit "
    "fixed vehicle ownership costs such as depreciation, insurance, parking, and tolls."
)


def calculate_scenario(
    request: SimulatorScenarioRequest,
    current_aqi: Optional[int] = None,
    current_pm25: Optional[float] = None,
    current_category: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Executes a deterministic simulation comparing baseline commute vs. simulated scenario.
    """
    # 1. Normalize Modes
    baseline_key = request.baseline_mode.lower()
    if baseline_key not in EMISSION_FACTOR_METRICS:
        baseline_key = "petrol_car"

    target_key = request.target_mode.lower()
    if target_key == "same_as_baseline":
        target_key = baseline_key
    elif target_key not in EMISSION_FACTOR_METRICS:
        target_key = "metro_rail"

    baseline_info = EMISSION_FACTOR_METRICS.get(baseline_key, EMISSION_FACTOR_METRICS["petrol_car"])
    target_info = EMISSION_FACTOR_METRICS.get(target_key, EMISSION_FACTOR_METRICS["metro_rail"])

    # 2. Distance and Commuting Days Calculations
    one_way_km = float(request.one_way_distance_km)
    working_days = int(request.working_days_per_week)
    wfh_days = min(int(request.wfh_days_per_week), working_days)
    in_office_days = max(0, working_days - wfh_days)

    # Baseline assumes standard 0 WFH days over full working days
    baseline_weekly_km = one_way_km * 2.0 * working_days
    simulated_weekly_km = one_way_km * 2.0 * in_office_days

    annual_weeks = 48.0
    baseline_annual_km = baseline_weekly_km * annual_weeks
    simulated_annual_km = simulated_weekly_km * annual_weeks

    # 3. Carbon Emissions (kg CO2e)
    b_factor = float(baseline_info["factor"])
    t_factor = float(target_info["factor"])

    b_weekly_co2 = round(baseline_weekly_km * b_factor, 2)
    s_weekly_co2 = round(simulated_weekly_km * t_factor, 2)

    b_annual_co2 = round(baseline_annual_km * b_factor, 2)
    s_annual_co2 = round(simulated_annual_km * t_factor, 2)

    b_monthly_co2 = round(b_annual_co2 / 12.0, 2)
    s_monthly_co2 = round(s_annual_co2 / 12.0, 2)

    weekly_co2_saved = round(max(0.0, b_weekly_co2 - s_weekly_co2), 2)
    annual_co2_saved = round(max(0.0, b_annual_co2 - s_annual_co2), 2)

    if b_annual_co2 > 0:
        pct_co2_reduction = round((annual_co2_saved / b_annual_co2) * 100.0, 1)
    else:
        pct_co2_reduction = 0.0

    tree_seedlings = round(annual_co2_saved / 21.77, 1)

    carbon_outcome = CarbonOutcome(
        baseline_weekly_co2_kg=b_weekly_co2,
        simulated_weekly_co2_kg=s_weekly_co2,
        baseline_monthly_co2_kg=b_monthly_co2,
        simulated_monthly_co2_kg=s_monthly_co2,
        baseline_annual_co2_kg=b_annual_co2,
        simulated_annual_co2_kg=s_annual_co2,
        weekly_co2_saved_kg=weekly_co2_saved,
        annual_co2_saved_kg=annual_co2_saved,
        percentage_co2_reduction=pct_co2_reduction,
        tree_seedlings_equivalent=tree_seedlings,
    )

    # 4. Out-of-Pocket Cost Calculations (₹ INR)
    b_cost_per_km = float(COST_PER_KM_INR.get(baseline_key, {}).get("cost_inr", 7.14))
    t_cost_per_km = float(COST_PER_KM_INR.get(target_key, {}).get("cost_inr", 2.50))

    b_annual_cost = round(baseline_annual_km * b_cost_per_km, 2)
    s_annual_cost = round(simulated_annual_km * t_cost_per_km, 2)

    b_monthly_cost = round(b_annual_cost / 12.0, 2)
    s_monthly_cost = round(s_annual_cost / 12.0, 2)

    annual_cost_savings = round(b_annual_cost - s_annual_cost, 2)
    monthly_cost_savings = round(b_monthly_cost - s_monthly_cost, 2)

    if b_annual_cost > 0:
        pct_cost_reduction = round((annual_cost_savings / b_annual_cost) * 100.0, 1)
    else:
        pct_cost_reduction = 0.0

    cost_outcome = CostOutcome(
        baseline_cost_per_km_inr=b_cost_per_km,
        target_cost_per_km_inr=t_cost_per_km,
        baseline_monthly_cost_inr=b_monthly_cost,
        simulated_monthly_cost_inr=s_monthly_cost,
        baseline_annual_cost_inr=b_annual_cost,
        simulated_annual_cost_inr=s_annual_cost,
        monthly_cost_savings_inr=monthly_cost_savings,
        annual_cost_savings_inr=annual_cost_savings,
        percentage_cost_reduction=pct_cost_reduction,
        cost_disclaimer=(
            "Estimated direct operating expenses (fuel, electricity tariff, or public transit ticket fare). "
            "Excludes fixed capital depreciation, insurance, road taxes, parking fees, and toll charges."
        ),
    )

    # 5. Personal Exposure & Health Risk Assessment
    exposure_outcome = _evaluate_personal_exposure(
        target_mode=target_key,
        wfh_days=wfh_days,
        working_days=working_days,
        peak_traffic_avoidance=request.peak_traffic_avoidance,
        current_aqi=current_aqi,
        current_pm25=current_pm25,
        current_category=current_category,
    )

    return {
        "scenario_inputs": request,
        "baseline_display_name": baseline_info["display_name"],
        "target_display_name": target_info["display_name"],
        "in_office_days_per_week": in_office_days,
        "baseline_weekly_km": round(baseline_weekly_km, 1),
        "simulated_weekly_km": round(simulated_weekly_km, 1),
        "carbon": carbon_outcome,
        "cost": cost_outcome,
        "exposure": exposure_outcome,
        "assumptions": ASSUMPTIONS_DOCUMENTATION,
        "methodology_notes": UNCERTAINTY_METHODOLOGY_NOTES,
    }


def _evaluate_personal_exposure(
    target_mode: str,
    wfh_days: int,
    working_days: int,
    peak_traffic_avoidance: bool,
    current_aqi: Optional[int],
    current_pm25: Optional[float],
    current_category: Optional[str],
) -> ExposureOutcome:
    """
    Evaluates personal PM2.5 inhalation risk considering live city air quality,
    enclosed vs open-air transit, WFH reduction, and rush hour avoidance.
    """
    aqi_val = current_aqi if current_aqi is not None else 125
    pm25_val = current_pm25 if current_pm25 is not None else 45.0
    cat_str = current_category or "Moderate"

    # Peak traffic benefit note
    peak_note = None
    if peak_traffic_avoidance:
        peak_note = (
            "Off-Peak Timing Advantage: Commuting outside the morning boundary layer inversion (7:00–10:00 AM) "
            "and evening cooling rush hours reduces personal exposure to fresh diesel exhaust, black carbon, "
            "and nitrogen dioxide (NO₂) plumes by approximately 25–40%."
        )

    # Case 1: Complete or Substantial WFH
    if wfh_days == working_days and working_days > 0:
        return ExposureOutcome(
            exposure_level="minimal_risk",
            exposure_badge="Zero Commute Exposure",
            exposure_title="Total Elimination of On-Road Pollution Inhalation",
            exposure_warning=(
                f"100% Remote Work eliminates on-road toxic emissions exposure entirely. Even though current outdoor "
                f"city air is {cat_str} (US AQI {aqi_val}, PM2.5 {pm25_val} µg/m³), remaining indoors shields you "
                f"from high-concentration arterial road exhaust and brake dust."
            ),
            health_recommendation=(
                "Maintain clean indoor air by keeping windows sealed during morning smog hours and running an air "
                "purifier in your primary home workspace."
            ),
            peak_traffic_benefit=peak_note,
            current_city_aqi=current_aqi,
            current_city_pm25=current_pm25,
            current_aqi_category=current_category,
            inhalation_factor_comparison="Resting indoor minute volume (~6–8 L/min) vs. outdoor cycling (30–45 L/min).",
        )

    # Case 2: Open-Air Active Mobility (Cycling / Walking) under Elevated or Severe AQI
    if target_mode in ["cycling", "walking"]:
        if aqi_val > 150:
            return ExposureOutcome(
                exposure_level="high_risk",
                exposure_badge="Severe Inhalation Hazard",
                exposure_title="Acute Health Risk: Elevated Toxic Inhalation",
                exposure_warning=(
                    f"CRITICAL HEALTH CONFLICT: Ambient air is {cat_str} (US AQI {aqi_val}, PM2.5 {pm25_val} µg/m³). "
                    f"Pedal cycling or walking increases breathing minute volume from ~7 L/min to 30–45 L/min, multiplying "
                    f"fine particulate deposition into pulmonary alveoli by 400% compared to remaining inside an enclosed vehicle. "
                    f"Active commuting is clinically hazardous under these conditions despite zero greenhouse emissions."
                ),
                health_recommendation=(
                    "Postpone active cycling/walking until ambient US AQI drops below 100. For now, choose an enclosed "
                    "mode such as Metro Rail or a carpool with AC cabin recirculation."
                ),
                peak_traffic_benefit=peak_note,
                current_city_aqi=current_aqi,
                current_city_pm25=current_pm25,
                current_aqi_category=current_category,
                inhalation_factor_comparison="Active cycling causes ~4x greater particulate lung deposition during severe smog.",
            )
        elif aqi_val > 100:
            return ExposureOutcome(
                exposure_level="elevated_risk",
                exposure_badge="Moderate Inhalation Caution",
                exposure_title="Particulate Caution for Sensitive Respiratory Groups",
                exposure_warning=(
                    f"Outdoor air is {cat_str} (US AQI {aqi_val}, PM2.5 {pm25_val} µg/m³). Cycling or walking offers "
                    f"great physical exercise and zero carbon, but heightened ventilation will pull elevated particulate "
                    f"matter into your airway."
                ),
                health_recommendation=(
                    "If cycling, wear a certified, well-sealed N95 or FFP2 respirator mask with an exhalation valve. "
                    "Choose interior green corridors away from heavy diesel truck thoroughfares."
                ),
                peak_traffic_benefit=peak_note,
                current_city_aqi=current_aqi,
                current_city_pm25=current_pm25,
                current_aqi_category=current_category,
                inhalation_factor_comparison="Elevated respiration increases intake; wear a snug-fitting N95 mask.",
            )
        else:
            return ExposureOutcome(
                exposure_level="low_risk",
                exposure_badge="Safe Active Commute",
                exposure_title="Optimal Window for Active Zero-Emission Travel",
                exposure_warning=(
                    f"Current outdoor air is {cat_str} (US AQI {aqi_val}, PM2.5 {pm25_val} µg/m³). Particulate "
                    f"concentrations are within safe limits for outdoor aerobic activity."
                ),
                health_recommendation=(
                    "Ideal conditions for cycling or walking! You eliminate vehicular carbon completely while enjoying "
                    "cardiovascular health benefits without toxic particulate risks."
                ),
                peak_traffic_benefit=peak_note,
                current_city_aqi=current_aqi,
                current_city_pm25=current_pm25,
                current_aqi_category=current_category,
                inhalation_factor_comparison="Healthy particulate window: cardiovascular exercise benefits outweigh particulate risk.",
            )

    # Case 3: Two-Wheeler Commute
    if target_mode == "two_wheeler":
        return ExposureOutcome(
            exposure_level="elevated_risk" if aqi_val > 100 else "moderate_risk",
            exposure_badge="Direct Tailpipe Inhalation",
            exposure_title="Direct Roadside Exhaust Plume Exposure",
            exposure_warning=(
                f"Two-wheeler riders are directly exposed to tailpipe emissions from preceding buses and trucks. "
                f"With current air at {cat_str} (US AQI {aqi_val}), roadside concentrations of elemental carbon "
                f"and ultra-fine particles can be 2–3x higher than ambient rooftop background readings."
            ),
            health_recommendation=(
                "Wear an N95 respirator mask under your helmet, maintain a 10-meter cushion behind heavy diesel vehicles, "
                "and avoid idling in enclosed traffic bottlenecks."
            ),
            peak_traffic_benefit=peak_note,
            current_city_aqi=current_aqi,
            current_city_pm25=current_pm25,
            current_aqi_category=current_category,
            inhalation_factor_comparison="Direct open helmet breathing; exposes rider to road-level aerosol plumes.",
        )

    # Case 4: Metro Rail
    if target_mode == "metro_rail":
        return ExposureOutcome(
            exposure_level="low_risk",
            exposure_badge="Enclosed Filtered Transit",
            exposure_title="High-Shielding Inhalation Defense",
            exposure_warning=(
                f"Metro coaches and underground stations feature centralized air handling and mechanical filtration. "
                f"Commuting via Metro bypasses surface-level vehicle exhaust queues completely."
            ),
            health_recommendation=(
                "Metro is the gold standard for high-pollution days: it combines minimal greenhouse emissions (0.015 kg/km) "
                "with effective physical shielding from toxic roadway smog."
            ),
            peak_traffic_benefit=peak_note,
            current_city_aqi=current_aqi,
            current_city_pm25=current_pm25,
            current_aqi_category=current_category,
            inhalation_factor_comparison="Station and train HVAC filters eliminate up to 50–70% of coarse and fine dust.",
        )

    # Case 5: Enclosed Private or Shared Vehicles (Car, EV, Carpool)
    return ExposureOutcome(
        exposure_level="low_risk" if peak_traffic_avoidance else "moderate_risk",
        exposure_badge="Cabin Air Defense",
        exposure_title="Cabin Filter Defense with Recirculation",
        exposure_warning=(
            f"Enclosed automotive cabins isolate you from external road air if cabin air recirculation is activated. "
            f"However, idling in heavy peak-hour traffic can cause cabin CO₂ buildup and slow particle infiltration."
        ),
        health_recommendation=(
            "Set car climate control to 'Air Recirculation' mode when traversing heavy traffic corridors to block "
            "incoming particulate plumes, and upgrade cabin cabin filters to PM2.5 activated carbon grade."
        ),
        peak_traffic_benefit=peak_note,
        current_city_aqi=current_aqi,
        current_city_pm25=current_pm25,
        current_aqi_category=current_category,
        inhalation_factor_comparison="Cabin filtration cuts intake by 40–80% when air recirculation mode is engaged.",
    )


def generate_rule_based_transition_advice(
    scenario: Dict[str, Any],
    user_lifestyle: Optional[LifestylePreference],
) -> str:
    """
    Generates deterministic, actionable transition guidance tailored to the user's scenario.
    """
    inputs: SimulatorScenarioRequest = scenario["scenario_inputs"]
    target_mode = inputs.target_mode
    wfh_days = inputs.wfh_days_per_week
    co2_saved = scenario["carbon"].annual_co2_saved_kg
    cost_saved = scenario["cost"].annual_cost_savings_inr

    advice_points = []

    if co2_saved > 0:
        advice_points.append(
            f"Adopting this routine saves approximately {co2_saved:.1f} kg CO₂e annually "
            f"(equivalent to growing {scenario['carbon'].tree_seedlings_equivalent} tree seedlings for a decade)."
        )

    if cost_saved > 0:
        advice_points.append(
            f"You will save an estimated ₹{cost_saved:,.0f} per year in direct operating costs."
        )
    elif cost_saved < 0:
        advice_points.append(
            f"Estimated out-of-pocket costs will be ~₹{abs(cost_saved):,.0f} higher per year, but this delivers "
            f"substantial carbon abatement and avoids traffic stress."
        )

    if wfh_days > 0:
        advice_points.append(
            f"Setting up a dedicated clean-air home workspace for your {wfh_days} remote day(s) eliminates on-road "
            f"exposure completely while reclaiming commute hours for personal wellbeing."
        )

    if target_mode == "metro_rail":
        advice_points.append(
            "Acquire a transit smartcard or unified mobility app to bypass ticket counters. "
            "Pair your metro route with short walking or e-rickshaw last-mile connections."
        )
    elif target_mode == "carpool":
        advice_points.append(
            "Establish a fixed pickup corridor and shared digital calendar with your carpool partner to ensure "
            "punctuality and keep routes efficient."
        )
    elif target_mode == "electric_vehicle":
        advice_points.append(
            "Schedule EV charging overnight during off-peak grid hours to reduce charging cost and minimize "
            "peak coal-fired grid carbon intensity."
        )
    elif target_mode in ["cycling", "walking"]:
        advice_points.append(
            "Always inspect PavitraAir's live AQI card before heading out. Keep an N95 mask in your bag for unexpected "
            "localized dust plumes."
        )

    if inputs.peak_traffic_avoidance:
        advice_points.append(
            "Shift your departure time by 30–45 minutes earlier or later to escape the dense morning thermal inversion "
            "trap and enjoy smoother travel speeds."
        )

    return " ".join(advice_points)


class SimulatorEngine:
    """
    Orchestrates what-if scenario simulations with live environmental telemetry and optional Gemini AI synthesis.
    """

    @classmethod
    async def get_defaults_for_user(
        cls,
        user: User,
        db: Session,
        location_override: Optional[str] = None,
        lat_override: Optional[float] = None,
        lon_override: Optional[float] = None,
    ) -> SimulatorDefaultsResponse:
        """
        Extracts pre-populated simulator defaults from the user profile and live environmental data.
        """
        ctx = await collect_recommendation_context(
            user=user,
            location_name=location_override,
            latitude=lat_override,
            longitude=lon_override,
        )
        env_data = ctx.get("environmental", {})
        profile = ctx.get("profile", {})
        city_name = profile.get("city") or env_data.get("location") or "Your City"

        lifestyle = user.lifestyle
        baseline_mode = "petrol_car"
        one_way_km = 12.0

        if lifestyle:
            raw_mode = (lifestyle.transportation_method or "").lower()
            if "two" in raw_mode or "bike" in raw_mode or "scooter" in raw_mode:
                baseline_mode = "two_wheeler"
            elif "metro" in raw_mode or "train" in raw_mode:
                baseline_mode = "metro_rail"
            elif "bus" in raw_mode:
                baseline_mode = "diesel_bus"
            elif "carpool" in raw_mode or "shared" in raw_mode:
                baseline_mode = "carpool"
            elif "electric" in raw_mode or "ev" in raw_mode:
                baseline_mode = "electric_vehicle"
            elif "cycl" in raw_mode:
                baseline_mode = "cycling"
            elif "walk" in raw_mode:
                baseline_mode = "walking"
            elif "car" in raw_mode or "drive" in raw_mode:
                baseline_mode = "petrol_car"

            raw_dist = lifestyle.commute_distance or ""
            if "below 5" in raw_dist.lower() or "< 5" in raw_dist.lower():
                one_way_km = 4.0
            elif "5-10" in raw_dist.lower() or "5–10" in raw_dist.lower():
                one_way_km = 7.5
            elif "10-15" in raw_dist.lower() or "10–15" in raw_dist.lower():
                one_way_km = 12.5
            elif "15-25" in raw_dist.lower() or "15–25" in raw_dist.lower():
                one_way_km = 20.0
            elif "above 25" in raw_dist.lower() or "> 25" in raw_dist.lower():
                one_way_km = 30.0

        # Target mode default: if user is on car or 2-wheeler, suggest metro_rail; otherwise ev or carpool
        target_mode = "metro_rail" if baseline_mode in ["petrol_car", "diesel_car", "two_wheeler"] else "electric_vehicle"

        available_modes = [
            {"mode_key": k, "display_name": v["display_name"], "category": v["category"], "factor": v["factor"]}
            for k, v in EMISSION_FACTOR_METRICS.items()
            if k != "remote_work"
        ]

        return SimulatorDefaultsResponse(
            baseline_mode=baseline_mode,
            target_mode=target_mode,
            one_way_distance_km=one_way_km,
            working_days_per_week=5,
            wfh_days_per_week=0,
            peak_traffic_avoidance=False,
            user_occupation=lifestyle.occupation if lifestyle else None,
            user_city=city_name,
            current_aqi=env_data.get("aqi"),
            current_pm25=env_data.get("pm25"),
            current_aqi_category=env_data.get("aqi_category"),
            presets=SIMULATOR_PRESETS,
            available_modes=available_modes,
        )

    @classmethod
    async def run_simulation(
        cls,
        user: User,
        request: SimulatorScenarioRequest,
        db: Session,
    ) -> SimulatorRunResponse:
        """
        Runs the simulation scenario, fetching live environmental telemetry for exposure analysis.
        """
        ctx = await collect_recommendation_context(
            user=user,
            location_name=request.location_name,
            latitude=request.latitude,
            longitude=request.longitude,
        )

        env_data = ctx.get("environmental", {})
        current_aqi = env_data.get("aqi")
        current_pm25 = env_data.get("pm25")
        current_cat = env_data.get("aqi_category")
        loc_name = env_data.get("location") or request.location_name or "Your City"

        # Deterministic math & exposure modeling
        scenario_result = calculate_scenario(
            request=request,
            current_aqi=current_aqi,
            current_pm25=current_pm25,
            current_category=current_cat,
        )

        rule_advice = generate_rule_based_transition_advice(
            scenario=scenario_result,
            user_lifestyle=user.lifestyle,
        )

        transition_advice = rule_advice
        source = "rule_based_fallback"

        # Try Gemini if configured
        try:
            gemini = GeminiProvider()
            if gemini.is_configured:
                ai_prompt = (
                    f"User Scenario Simulation:\n"
                    f"- City: {loc.resolved.name} (Current AQI: {current_aqi}, Category: {current_cat})\n"
                    f"- Commute Shift: From {scenario_result['baseline_display_name']} to {scenario_result['target_display_name']}\n"
                    f"- Distance: {request.one_way_distance_km} km one-way, {request.working_days_per_week} days/wk, {request.wfh_days_per_week} WFH days\n"
                    f"- Off-Peak Timing: {'Yes' if request.peak_traffic_avoidance else 'No'}\n"
                    f"- Carbon Saved: {scenario_result['carbon'].annual_co2_saved_kg} kg CO2e/yr\n"
                    f"- Cost Savings: ₹{scenario_result['cost'].annual_cost_savings_inr:,.0f}/yr\n"
                    f"- Exposure Note: {scenario_result['exposure'].exposure_warning}\n"
                    f"Provide 2-3 concise, encouraging sentences of practical transition advice for this user. "
                    f"Highlight concrete steps and air safety. Do not use markdown headers or bullet symbols."
                )
                ai_resp = await gemini._call_model_with_fallback(
                    prompt=ai_prompt,
                    config=None,
                )
                if ai_resp and ai_resp.text:
                    transition_advice = ai_resp.text.strip()
                    source = "gemini"
        except Exception as e:
            logger.warning(f"Gemini transition advice failed; using rule-based fallback: {e}")
            transition_advice = rule_advice
            source = "rule_based_fallback"

        return SimulatorRunResponse(
            scenario_inputs=request,
            baseline_display_name=scenario_result["baseline_display_name"],
            target_display_name=scenario_result["target_display_name"],
            in_office_days_per_week=scenario_result["in_office_days_per_week"],
            baseline_weekly_km=scenario_result["baseline_weekly_km"],
            simulated_weekly_km=scenario_result["simulated_weekly_km"],
            carbon=scenario_result["carbon"],
            cost=scenario_result["cost"],
            exposure=scenario_result["exposure"],
            assumptions=scenario_result["assumptions"],
            methodology_notes=scenario_result["methodology_notes"],
            transition_advice=transition_advice,
            generation_source=source,
        )
