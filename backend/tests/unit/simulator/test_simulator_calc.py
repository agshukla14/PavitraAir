from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.models.user import LifestylePreference, User
from app.schemas.simulator import SimulatorScenarioRequest
from app.services.simulator.simulator_calc import (
    evaluate_personal_exposure,
    generate_rule_based_transition_advice,
)
from app.services.simulator.simulator_engine import SimulatorEngine


def test_simulator_calc_branches():
    # Active cycling with elevated AQI > 100
    exp_high = evaluate_personal_exposure("cycling", 0, 5, True, 130, 50.0, "Unhealthy for Sensitive Groups")
    assert exp_high.exposure_level == "elevated_risk"
    assert "N95" in exp_high.health_recommendation

    # Active walking with safe AQI <= 100
    exp_safe = evaluate_personal_exposure("walking", 0, 5, False, 45, 10.0, "Good")
    assert exp_safe.exposure_level == "low_risk"

    # Two-wheeler
    exp_2w = evaluate_personal_exposure("two_wheeler", 0, 5, False, 150, 70.0, "Unhealthy")
    assert "helmet" in exp_2w.health_recommendation.lower()

    # Metro rail
    exp_metro = evaluate_personal_exposure("metro_rail", 0, 5, True, 250, 150.0, "Very Unhealthy")
    assert exp_metro.exposure_level == "low_risk"
    assert "Metro is the gold standard" in exp_metro.health_recommendation


def test_simulator_rule_based_transition_advice_branches():
    req = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="carpool",
        one_way_distance_km=15.0,
        working_days_per_week=5,
        wfh_days_per_week=2,
        peak_traffic_avoidance=True,
    )
    scenario_carpool = {
        "scenario_inputs": req,
        "carbon": MagicMock(annual_co2_saved_kg=250.0, tree_seedlings_equivalent=4),
        "cost": MagicMock(annual_cost_savings_inr=-1200.0),  # Negative cost savings branch
    }
    adv_carpool = generate_rule_based_transition_advice(scenario_carpool, None)
    assert "higher per year" in adv_carpool
    assert "carpool partner" in adv_carpool
    assert "Shift your departure time" in adv_carpool

    # EV target mode
    req_ev = SimulatorScenarioRequest(
        baseline_mode="diesel_car",
        target_mode="electric_vehicle",
        one_way_distance_km=20.0,
        working_days_per_week=5,
        wfh_days_per_week=0,
        peak_traffic_avoidance=False,
    )
    scenario_ev = {
        "scenario_inputs": req_ev,
        "carbon": MagicMock(annual_co2_saved_kg=400.0, tree_seedlings_equivalent=6),
        "cost": MagicMock(annual_cost_savings_inr=15000.0),
    }
    adv_ev = generate_rule_based_transition_advice(scenario_ev, None)
    assert "EV charging overnight" in adv_ev

    # Cycling target mode
    req_cycle = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="cycling",
        one_way_distance_km=5.0,
        working_days_per_week=5,
        wfh_days_per_week=0,
        peak_traffic_avoidance=False,
    )
    scenario_cycle = {
        "scenario_inputs": req_cycle,
        "carbon": MagicMock(annual_co2_saved_kg=120.0, tree_seedlings_equivalent=2),
        "cost": MagicMock(annual_cost_savings_inr=8000.0),
    }
    adv_cycle = generate_rule_based_transition_advice(scenario_cycle, None)
    assert "PavitraAir's live AQI card" in adv_cycle


@pytest.mark.anyio
async def test_simulator_engine_user_defaults():
    modes_and_dists = [
        ("Two-wheeler scooter", "Below 5 km", "two_wheeler", 4.0),
        ("Train / Metro", "5-10 km", "metro_rail", 7.5),
        ("Public Bus", "10-15 km", "diesel_bus", 12.5),
        ("Shared Carpool", "15-25 km", "carpool", 20.0),
        ("Electric Car EV", "Above 25 km", "electric_vehicle", 30.0),
        ("Bicycle cycling", "< 5 km", "cycling", 4.0),
        ("Walking pedestrian", "5–10 km", "walking", 7.5),
    ]

    for raw_m, raw_d, exp_m, exp_d in modes_and_dists:
        u = User(id=1, email="test@pavitra.org")
        u.lifestyle = LifestylePreference(transportation_method=raw_m, commute_distance=raw_d)
        req = await SimulatorEngine.get_defaults_for_user(u, MagicMock())
        assert req.baseline_mode == exp_m
        assert req.one_way_distance_km == exp_d


@pytest.mark.anyio
async def test_simulator_engine_simulation_gemini_fallback():
    u = User(id=1, email="test@pavitra.org")
    req = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="metro_rail",
        one_way_distance_km=10.0,
        working_days_per_week=5,
        wfh_days_per_week=1,
        peak_traffic_avoidance=True,
    )

    with patch("app.services.simulator.simulator_engine.GeminiProvider") as mock_gp_cls:
        instance = MagicMock()
        instance.is_configured.return_value = True
        instance._call_model_with_fallback = AsyncMock(side_effect=Exception("Gemini quota error"))
        mock_gp_cls.return_value = instance

        res = await SimulatorEngine.run_simulation(u, req, MagicMock())
        assert res.generation_source == "rule_based_fallback"
        assert res.carbon.annual_co2_saved_kg > 0

    with patch("app.services.simulator.simulator_engine.GeminiProvider") as mock_gp_cls:
        instance = MagicMock()
        instance.is_configured.return_value = True
        instance._call_model_with_fallback = AsyncMock(return_value=MagicMock(text="Take metro early."))
        mock_gp_cls.return_value = instance

        res2 = await SimulatorEngine.run_simulation(u, req, MagicMock())
        assert res2.generation_source == "gemini"
        assert res2.transition_advice == "Take metro early."
