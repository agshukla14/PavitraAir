import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app
from app.models.impact import SustainabilityActionLog
from app.models.user import HouseholdMember, LifestylePreference, User, UserProfile
from app.services.impact.impact_engine import (
    calculate_co2_saved,
    parse_user_commute,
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


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_test_users():
    """Create test users User A and User B in the test database."""
    app.dependency_overrides[get_db] = override_get_db
    db = TestingSessionLocal()
    db.query(SustainabilityActionLog).delete()
    db.query(HouseholdMember).delete()
    db.query(LifestylePreference).delete()
    db.query(UserProfile).delete()
    db.query(User).delete()
    db.commit()

    # User A: Two-wheeler commuter (10-15 km commute)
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
        city="Ahmedabad",
        state="Gujarat",
        latitude=23.0225,
        longitude=72.5714,
        household_size=4,
        onboarding_completed=True,
    )
    db.add(profile_a)

    lifestyle_a = LifestylePreference(
        user_id=user_a.id,
        occupation="Field Specialist",
        transportation_method="Two-Wheeler",
        commute_distance="10-15 km",
        commute_time="Morning rush (7–10 AM)",
        outdoor_time="3-4 hours",
        exercise_frequency="Daily",
        work_environment="Outdoor",
        has_air_purifier=False,
    )
    db.add(lifestyle_a)

    # User B: Car commuter (5-10 km commute)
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
        city="Delhi",
        state="Delhi",
        latitude=28.6139,
        longitude=77.2090,
        household_size=3,
        onboarding_completed=True,
    )
    db.add(profile_b)

    lifestyle_b = LifestylePreference(
        user_id=user_b.id,
        occupation="Software Engineer",
        transportation_method="Car",
        commute_distance="5-10 km",
        commute_time="Evening rush (5–8 PM)",
        outdoor_time="< 1 hour",
        exercise_frequency="1-2 days/week",
        work_environment="Indoor / Remote",
        has_air_purifier=True,
    )
    db.add(lifestyle_b)

    db.commit()
    db.close()


def get_token(user_id: int) -> str:
    return create_access_token(user_id)


# -------------------------------------------------------------
# 1. Unauthenticated Security Tests
# -------------------------------------------------------------


def test_impact_unauthenticated_requests_blocked():
    """Verify all impact endpoints require authentication (401)."""
    r1 = client.get("/api/impact/summary")
    assert r1.status_code == 401

    r2 = client.post(
        "/api/impact/log",
        json={"baseline_mode": "petrol_car", "switched_mode": "metro_rail", "distance_km": 12.0},
    )
    assert r2.status_code == 401

    r3 = client.delete("/api/impact/log/1")
    assert r3.status_code == 401


# -------------------------------------------------------------
# 2. Deterministic Emission Calculation Tests
# -------------------------------------------------------------


def test_deterministic_co2_savings_calculation():
    """Verify deterministic CO2 math matches constants and yields non-negative savings."""
    # Petrol car (0.170) -> Metro rail (0.015) for 10 km = (0.170 - 0.015) * 10 = 1.55 kg
    saved_car_to_metro = calculate_co2_saved("petrol_car", "metro_rail", 10.0)
    assert saved_car_to_metro == 1.55

    # Two-wheeler (0.055) -> Cycling (0.000) for 10 km = 0.55 kg
    saved_bike_to_cycle = calculate_co2_saved("two_wheeler", "cycling", 10.0)
    assert saved_bike_to_cycle == 0.55

    # Diesel car (0.171) -> Electric Bus (0.035) for 20 km = (0.171 - 0.035) * 20 = 2.72 kg
    saved_diesel_to_bus = calculate_co2_saved("diesel_car", "diesel_bus", 20.0)
    assert saved_diesel_to_bus == 2.72

    # Inverted switch (Metro -> Car) must not result in negative savings
    saved_inverted = calculate_co2_saved("metro_rail", "petrol_car", 15.0)
    assert saved_inverted == 0.0


def test_parse_user_commute_baseline():
    """Verify commute mode and distance parsing from user lifestyle profile."""
    lifestyle = LifestylePreference(
        transportation_method="Two-Wheeler",
        commute_distance="10-15 km",
    )
    mode, dist = parse_user_commute(lifestyle)
    assert mode == "two_wheeler"
    assert dist == 15.0

    lifestyle_car = LifestylePreference(
        transportation_method="Petrol Car",
        commute_distance="5–10 km",
    )
    mode_car, dist_car = parse_user_commute(lifestyle_car)
    assert mode_car == "petrol_car"
    assert dist_car == 7.5


# -------------------------------------------------------------
# 3. GET /api/impact/summary Endpoint
# -------------------------------------------------------------


def test_get_impact_summary_baseline_and_mode_matrix():
    """Verify GET /api/impact/summary computes baseline footprint and mode comparisons."""
    token_a = get_token(1)  # Two-wheeler commuter, 15 km one-way = 150 km/week
    headers = {"Authorization": f"Bearer {token_a}"}

    response = client.get("/api/impact/summary", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True

    summary = data["data"]
    baseline = summary["baseline"]
    assert baseline["baseline_mode"] == "two_wheeler"
    assert baseline["one_way_km"] == 15.0
    assert baseline["weekly_km"] == 150.0  # 15 * 2 * 5
    # 150 km * 0.055 = 8.25 kg
    assert baseline["weekly_co2_kg"] == 8.25
    assert baseline["annual_co2_kg"] == 429.0  # 8.25 * 52

    # Check mode comparisons matrix
    comparisons = summary["mode_comparisons"]
    assert len(comparisons) >= 6
    metro_comp = next(c for c in comparisons if c["mode_key"] == "metro_rail")
    # 150 km * 52 * 0.015 = 117.0 kg
    assert metro_comp["annual_co2_kg"] == 117.0
    # Potential annual savings: 429.0 - 117.0 = 312.0 kg
    assert metro_comp["potential_annual_savings_kg"] == 312.0

    # Verify Scientific Distinction Note & Methodology Disclosure
    assert "Critical Scientific Distinction" in summary["scientific_distinction_note"]
    assert "CO₂e" in summary["scientific_distinction_note"]
    assert "PM2.5" in summary["scientific_distinction_note"]
    assert "Calculation Methodology" in summary["methodology_disclosure"]


# -------------------------------------------------------------
# 4. POST /api/impact/log & Cumulative Stats
# -------------------------------------------------------------


def test_log_action_and_cumulative_totals():
    """Verify logging sustainable actions updates cumulative totals and tree equivalence."""
    token_b = get_token(2)  # User B (Car commuter)
    headers = {"Authorization": f"Bearer {token_b}"}

    # Log 1: Switched from Petrol Car (0.170) to Metro Rail (0.015) for 20 km
    # Saved: (0.170 - 0.015) * 20 = 3.10 kg
    payload1 = {
        "action_type": "commute_switch",
        "baseline_mode": "petrol_car",
        "switched_mode": "metro_rail",
        "distance_km": 20.0,
        "note": "Took the Red Line metro to office",
    }
    r1 = client.post("/api/impact/log", json=payload1, headers=headers)
    assert r1.status_code == 201
    log1 = r1.json()["data"]
    assert log1["co2_saved_kg"] == 3.1
    assert "Metro" in log1["title"]

    # Log 2: Switched from Petrol Car (0.170) to Cycling (0.000) for 10 km
    # Saved: 0.170 * 10 = 1.70 kg
    payload2 = {
        "action_type": "active_travel",
        "baseline_mode": "petrol_car",
        "switched_mode": "cycling",
        "distance_km": 10.0,
        "note": "Morning bicycle commute",
    }
    r2 = client.post("/api/impact/log", json=payload2, headers=headers)
    assert r2.status_code == 201

    # Verify summary has cumulative totals: 3.10 + 1.70 = 4.80 kg, distance: 30 km
    sum_resp = client.get("/api/impact/summary", headers=headers)
    assert sum_resp.status_code == 200
    sum_data = sum_resp.json()["data"]
    assert sum_data["total_co2_saved_kg"] == 4.8
    assert sum_data["total_distance_km"] == 30.0
    assert sum_data["total_actions_logged"] == 2
    # 4.8 / 60.0 = 0.08 -> ~0.1 tree seedling equivalent (US EPA 60.0 kg/10yr benchmark)
    assert sum_data["tree_seedlings_equivalent"] == 0.1
    assert len(sum_data["recent_logs"]) == 2


# -------------------------------------------------------------
# 6. README Markdown Table Parity Test
# -------------------------------------------------------------


def test_readme_emission_factors_parity():
    """
    Automated test parsing the emission factor table from README.md
    and asserting exact parity with constants.py emission factors to prevent doc-drift.
    """
    import os
    import re

    # Locate docs/METHODOLOGY.md (where emission factors are documented)
    from pathlib import Path

    from app.utils.constants import EMISSION_FACTOR_METRICS

    curr = Path(__file__).resolve()
    base_dir = None
    for p in curr.parents:
        if (p / "docs" / "METHODOLOGY.md").exists() and (p / "backend").exists():
            base_dir = p
            break
    if not base_dir:
        base_dir = curr.parents[3]
    methodology_path = os.path.join(str(base_dir), "docs", "METHODOLOGY.md")
    assert os.path.exists(methodology_path), f"docs/METHODOLOGY.md not found at {methodology_path}"

    with open(methodology_path, encoding="utf-8") as f:
        methodology_content = f.read()

    # Parse rows like: | `petrol_car` | Petrol Car (Single Occupant) | 0.170 | private_motor | ... |
    pattern = re.compile(r"^\|\s*`?([a-z_]+)`?\s*\|\s*([^|]+)\s*\|\s*([0-9\.]+)\s*\|\s*([^|]+)\s*\|", re.MULTILINE)
    matches = pattern.findall(methodology_content)

    assert len(matches) >= len(EMISSION_FACTOR_METRICS), (
        f"Found {len(matches)} emission factor rows in docs/METHODOLOGY.md, expected at least {len(EMISSION_FACTOR_METRICS)}"
    )

    doc_factors = {}
    for mode_key, display_name, factor_str, category in matches:
        doc_factors[mode_key.strip()] = float(factor_str.strip())

    for key, data in EMISSION_FACTOR_METRICS.items():
        assert key in doc_factors, (
            f"Emission factor key '{key}' from constants.py missing in docs/METHODOLOGY.md table."
        )
        expected_factor = round(data["factor"], 3)
        actual_factor = round(doc_factors[key], 3)
        assert actual_factor == expected_factor, (
            f"Doc-drift detected for '{key}': docs/METHODOLOGY.md has {actual_factor}, but constants.py has {expected_factor}"
        )


# -------------------------------------------------------------
# 5. DELETE & Cross-User Data Isolation
# -------------------------------------------------------------


def test_delete_action_log_and_user_isolation():
    """Verify users can only delete their own action logs and other users are blocked."""
    token_a = get_token(1)
    token_b = get_token(2)
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User A logs an action
    log_resp = client.post(
        "/api/impact/log",
        json={"baseline_mode": "two_wheeler", "switched_mode": "metro_rail", "distance_km": 15.0},
        headers=headers_a,
    )
    log_id = log_resp.json()["data"]["id"]

    # User B attempts to delete User A's log -> 404 access denied
    del_forbidden = client.delete(f"/api/impact/log/{log_id}", headers=headers_b)
    assert del_forbidden.status_code == 404

    # User A deletes their own log -> 200 success
    del_success = client.delete(f"/api/impact/log/{log_id}", headers=headers_a)
    assert del_success.status_code == 200

    # Verify log is gone
    sum_a = client.get("/api/impact/summary", headers=headers_a)
    assert sum_a.json()["data"]["total_actions_logged"] == 0
