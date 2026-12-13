from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app
from app.models.user import HouseholdMember, LifestylePreference, User, UserProfile
from app.schemas.simulator import SimulatorScenarioRequest
from app.services.simulator.simulator_engine import (
    calculate_scenario,
)

# Setup isolated in-memory test database
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_test_users():
    """Create test users User A and User B in the test database."""
    app.dependency_overrides[get_db] = override_get_db
    db = TestingSessionLocal()
    db.query(HouseholdMember).delete()
    db.query(LifestylePreference).delete()
    db.query(UserProfile).delete()
    db.query(User).delete()
    db.commit()

    # User A: Petrol car commuter (10-15 km commute) in Delhi
    user_a = User(
        id=1,
        full_name="Aarav Sharma",
        email="aarav@pavitraair.org",
        password_hash="fakehash",
        is_active=True,
    )
    db.add(user_a)
    db.flush()

    profile_a = UserProfile(
        user_id=user_a.id,
        city="Delhi",
        state="Delhi",
        latitude=28.6139,
        longitude=77.2090,
        household_size=3,
        onboarding_completed=True,
    )
    db.add(profile_a)

    lifestyle_a = LifestylePreference(
        user_id=user_a.id,
        occupation="Software Architect",
        transportation_method="Car",
        commute_distance="10-15 km",
        commute_time="Morning rush (8–10 AM)",
        outdoor_time="1-2 hours",
        exercise_frequency="3-4 days/week",
        work_environment="Indoor / Office",
        has_air_purifier=True,
    )
    db.add(lifestyle_a)

    # User B: Two-wheeler commuter in Ahmedabad
    user_b = User(
        id=2,
        full_name="Priya Patel",
        email="priya@pavitraair.org",
        password_hash="fakehash",
        is_active=True,
    )
    db.add(user_b)
    db.flush()

    profile_b = UserProfile(
        user_id=user_b.id,
        city="Ahmedabad",
        state="Gujarat",
        latitude=23.0225,
        longitude=72.5714,
        household_size=4,
        onboarding_completed=True,
    )
    db.add(profile_b)

    lifestyle_b = LifestylePreference(
        user_id=user_b.id,
        occupation="Environmental Consultant",
        transportation_method="Two-Wheeler",
        commute_distance="5-10 km",
        commute_time="Evening rush (5–8 PM)",
        outdoor_time="< 1 hour",
        exercise_frequency="Daily",
        work_environment="Hybrid",
        has_air_purifier=False,
    )
    db.add(lifestyle_b)

    db.commit()
    db.close()


def get_token(user_id: int) -> str:
    return create_access_token(user_id)


# -------------------------------------------------------------
# 1. Authentication & Route Security
# -------------------------------------------------------------


def test_simulator_unauthenticated_requests_blocked():
    """Verify unauthenticated requests to /api/simulator/ defaults and run return 401."""
    res1 = client.get("/api/simulator/defaults")
    assert res1.status_code == 401

    res2 = client.post("/api/simulator/run", json={"baseline_mode": "petrol_car", "target_mode": "metro_rail"})
    assert res2.status_code == 401


# -------------------------------------------------------------
# 2. Scenario Math & Deterministic Engine
# -------------------------------------------------------------


def test_deterministic_carbon_and_cost_calculation():
    """
    Test exact mathematical modeling:
    - 12 km one-way, 5 working days, 0 WFH days = 120 km/week = 5,760 km/year (48 weeks).
    - Petrol Car (0.170 kg/km, ₹7.14/km) -> 979.2 kg CO2e, ₹41,126.4
    - Metro Rail (0.015 kg/km, ₹2.50/km) -> 86.4 kg CO2e, ₹14,400.0
    - Carbon Saved = 892.8 kg CO2e (91.2% reduction)
    - Cost Saved = ₹26,726.4
    """
    req = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="metro_rail",
        one_way_distance_km=12.0,
        working_days_per_week=5,
        wfh_days_per_week=0,
        peak_traffic_avoidance=False,
    )

    result = calculate_scenario(
        req, current_aqi=120, current_pm25=42.0, current_category="Unhealthy for Sensitive Groups"
    )

    assert result["baseline_weekly_km"] == 120.0
    assert result["simulated_weekly_km"] == 120.0
    assert result["in_office_days_per_week"] == 5

    carbon = result["carbon"]
    assert carbon.baseline_annual_co2_kg == 979.2
    assert carbon.simulated_annual_co2_kg == 86.4
    assert carbon.annual_co2_saved_kg == 892.8
    assert carbon.percentage_co2_reduction == 91.2
    # 892.8 / 60.0 = 14.88 -> ~14.9 tree seedlings (US EPA 60.0 kg/10yr benchmark)
    assert carbon.tree_seedlings_equivalent == 14.9

    cost = result["cost"]
    assert cost.baseline_annual_cost_inr == 41126.4
    assert cost.simulated_annual_cost_inr == 14400.0
    assert cost.annual_cost_savings_inr == 26726.4
    assert cost.percentage_cost_reduction == 65.0


def test_wfh_scaling_and_distance_reduction():
    """
    Test WFH days scaling:
    - 15 km one-way, 5 working days, 2 WFH days -> 3 in-office days.
    - Baseline: 15 * 2 * 5 = 150 km/wk -> 7,200 km/yr.
    - Simulated: 15 * 2 * 3 = 90 km/wk -> 4,320 km/yr.
    - Kept in petrol_car: 40% reduction in carbon and cost.
    """
    req = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="same_as_baseline",
        one_way_distance_km=15.0,
        working_days_per_week=5,
        wfh_days_per_week=2,
        peak_traffic_avoidance=False,
    )

    result = calculate_scenario(req)
    assert result["in_office_days_per_week"] == 3
    assert result["baseline_weekly_km"] == 150.0
    assert result["simulated_weekly_km"] == 90.0

    carbon = result["carbon"]
    assert carbon.percentage_co2_reduction == 40.0
    cost = result["cost"]
    assert cost.percentage_cost_reduction == 40.0


# -------------------------------------------------------------
# 3. Personal Exposure & Health Risk Warnings
# -------------------------------------------------------------


def test_exposure_assessment_severe_aqi_active_mobility_warning():
    """
    Verify that switching to cycling or walking in severe AQI (> 150)
    triggers high_risk and a severe inhalation hazard warning despite zero tailpipe emissions.
    """
    req = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="cycling",
        one_way_distance_km=6.0,
        working_days_per_week=5,
        wfh_days_per_week=0,
    )

    result = calculate_scenario(req, current_aqi=185, current_pm25=95.0, current_category="Unhealthy")
    exposure = result["exposure"]

    assert exposure.exposure_level == "high_risk"
    assert exposure.exposure_badge == "Severe Inhalation Hazard"
    assert "CRITICAL HEALTH CONFLICT" in exposure.exposure_warning
    assert "alveoli by 400%" in exposure.exposure_warning
    assert "Postpone active cycling" in exposure.health_recommendation


def test_exposure_assessment_full_wfh_zero_commute():
    """Verify that 100% WFH yields minimal_risk with zero on-road pollution exposure."""
    req = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="petrol_car",
        one_way_distance_km=10.0,
        working_days_per_week=5,
        wfh_days_per_week=5,
    )

    result = calculate_scenario(req, current_aqi=190, current_pm25=110.0, current_category="Very Unhealthy")
    exposure = result["exposure"]

    assert exposure.exposure_level == "minimal_risk"
    assert exposure.exposure_badge == "Zero Commute Exposure"
    assert "Total Elimination" in exposure.exposure_title


def test_peak_traffic_avoidance_benefit():
    """Verify that enabling peak_traffic_avoidance includes rush-hour boundary layer avoidance text."""
    req = SimulatorScenarioRequest(
        baseline_mode="petrol_car",
        target_mode="electric_vehicle",
        one_way_distance_km=10.0,
        working_days_per_week=5,
        wfh_days_per_week=0,
        peak_traffic_avoidance=True,
    )

    result = calculate_scenario(req, current_aqi=110, current_pm25=38.0, current_category="Moderate")
    exposure = result["exposure"]

    assert exposure.peak_traffic_benefit is not None
    assert "Off-Peak Timing Advantage" in exposure.peak_traffic_benefit
    assert "25–40%" in exposure.peak_traffic_benefit


# -------------------------------------------------------------
# 4. API Endpoints: GET /defaults & POST /run
# -------------------------------------------------------------


@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=False)
def test_get_simulator_defaults_for_user(mock_gemini):
    """Verify GET /api/simulator/defaults extracts user profile baseline and presets."""
    token = get_token(1)  # User A: Car, 10-15 km commute
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/simulator/defaults", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True

    defaults = data["data"]
    assert defaults["baseline_mode"] == "petrol_car"
    assert defaults["one_way_distance_km"] == 12.5  # 10-15 km maps to 12.5 km
    assert defaults["working_days_per_week"] == 5
    assert defaults["wfh_days_per_week"] == 0
    assert len(defaults["presets"]) >= 4
    assert len(defaults["available_modes"]) >= 8


@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=False)
def test_post_simulator_run_endpoint(mock_gemini):
    """Verify POST /api/simulator/run executes simulation and returns complete breakdown."""
    token = get_token(1)
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "baseline_mode": "petrol_car",
        "target_mode": "metro_rail",
        "one_way_distance_km": 10.0,
        "working_days_per_week": 5,
        "wfh_days_per_week": 1,
        "peak_traffic_avoidance": True,
    }

    res = client.post("/api/simulator/run", headers=headers, json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True

    run_res = data["data"]
    assert run_res["baseline_display_name"] == "Petrol Car (Single Occupant)"
    assert run_res["target_display_name"] == "Metro / Electric Rapid Transit"
    assert run_res["in_office_days_per_week"] == 4
    assert run_res["simulated_weekly_km"] == 80.0  # 10 * 2 * 4

    carbon = run_res["carbon"]
    assert carbon["annual_co2_saved_kg"] > 0
    assert carbon["percentage_co2_reduction"] > 85.0

    cost = run_res["cost"]
    assert cost["annual_cost_savings_inr"] > 0

    assert len(run_res["assumptions"]) >= 6
    assert "Methodology & Uncertainty Disclosure" in run_res["methodology_notes"]
    assert len(run_res["transition_advice"]) > 20
    assert run_res["generation_source"] == "rule_based_fallback"
