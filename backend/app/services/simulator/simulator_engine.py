import logging

from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.simulator import (
    SimulatorDefaultsResponse,
    SimulatorRunResponse,
    SimulatorScenarioRequest,
)
from app.services.ai import GeminiProvider
from app.services.recommendations import collect_recommendation_context
from app.utils.constants import EMISSION_FACTOR_METRICS

from .simulator_calc import (
    calculate_scenario,
    generate_rule_based_transition_advice,
)
from .simulator_presets import (
    SIMULATOR_PRESETS,
)

logger = logging.getLogger("pavitraair.simulator")


class SimulatorEngine:
    """
    Orchestrates what-if scenario simulations with live environmental telemetry and optional Gemini AI synthesis.
    """

    @classmethod
    async def get_defaults_for_user(
        cls,
        user: User,
        db: Session,
        location_override: str | None = None,
        lat_override: float | None = None,
        lon_override: float | None = None,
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
        target_mode = (
            "metro_rail" if baseline_mode in ["petrol_car", "diesel_car", "two_wheeler"] else "electric_vehicle"
        )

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
            if gemini.is_configured():
                ai_prompt = (
                    f"User Scenario Simulation:\n"
                    f"- City: {loc_name} (Current AQI: {current_aqi}, Category: {current_cat})\n"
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
