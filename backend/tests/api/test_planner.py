from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app
from app.models.action_plan import DailyActionItem, DailyActionPlan
from app.models.user import HouseholdMember, LifestylePreference, User, UserProfile
from app.services.planner.action_plan_engine import generate_rule_based_action_plan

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
    db.query(DailyActionItem).delete()
    db.query(DailyActionPlan).delete()
    db.query(HouseholdMember).delete()
    db.query(LifestylePreference).delete()
    db.query(UserProfile).delete()
    db.query(User).delete()
    db.commit()

    # User A: Two-wheeler commuter with children in Ahmedabad (no air purifier)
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

    household_a = HouseholdMember(
        user_id=user_a.id,
        children_count=2,
        teenagers_count=0,
        adults_count=2,
        elderly_count=0,
    )
    db.add(household_a)

    lifestyle_a = LifestylePreference(
        user_id=user_a.id,
        occupation="Delivery Operations",
        transportation_method="Two-Wheeler",
        commute_distance="10-15 km",
        commute_time="Morning rush (7–10 AM)",
        outdoor_time="3-4 hours",
        exercise_frequency="Daily",
        work_environment="Outdoor",
        has_air_purifier=False,
    )
    db.add(lifestyle_a)

    # User B: Metro/Car commuter with elderly members and HEPA air purifier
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

    household_b = HouseholdMember(
        user_id=user_b.id,
        children_count=0,
        teenagers_count=0,
        adults_count=2,
        elderly_count=1,
    )
    db.add(household_b)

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


def get_token(user_id: int, email: str = "") -> str:
    return create_access_token(user_id)


# -------------------------------------------------------------
# 1. Unauthenticated Security Tests
# -------------------------------------------------------------


def test_planner_unauthenticated_requests_blocked():
    """Verify all planner endpoints require authentication."""
    r1 = client.get("/api/planner/today")
    assert r1.status_code == 401

    r2 = client.post("/api/planner/generate")
    assert r2.status_code == 401

    r3 = client.patch("/api/planner/items/1", json={"is_completed": True})
    assert r3.status_code == 401


# -------------------------------------------------------------
# 2. Rule-Based Fallback Generator Logic
# -------------------------------------------------------------


def test_rule_based_action_plan_personalization():
    """Verify the rule-based fallback personalizes correctly for different AQI & lifestyle setups."""
    # Context 1: Poor AQI, Two-wheeler, No purifier
    context_poor_bike = {
        "environmental": {"aqi": 165, "pm25": 85.0, "location": "Ahmedabad"},
        "lifestyle": {"transportation_method": "Two-Wheeler", "has_air_purifier": False},
        "household": {"has_vulnerable_members": True},
        "profile": {"city": "Ahmedabad"},
    }
    plan1 = generate_rule_based_action_plan(context_poor_bike)
    assert plan1["overall_status"] == "unhealthy"
    assert len(plan1["items"]) == 6

    # Verify time slot distribution: 2 morning, 2 afternoon, 2 evening
    slots = [i["time_slot"] for i in plan1["items"]]
    assert slots.count("morning") == 2
    assert slots.count("afternoon") == 2
    assert slots.count("evening") == 2

    # Verify N95 mask recommendation in morning for two-wheeler
    morning_titles = [i["title"] for i in plan1["items"] if i["time_slot"] == "morning"]
    assert any("N95" in t for t in morning_titles)

    # Verify no-purifier sleeping sanctuary advice in evening
    evening_desc = " ".join([i["description"] for i in plan1["items"] if i["time_slot"] == "evening"])
    assert "bedroom" in evening_desc.lower()

    # Context 2: Good AQI, Car, Has Purifier
    context_good_car = {
        "environmental": {"aqi": 42, "pm25": 10.0, "location": "Mysuru"},
        "lifestyle": {"transportation_method": "Car", "has_air_purifier": True},
        "household": {"has_vulnerable_members": False},
        "profile": {"city": "Mysuru"},
    }
    plan2 = generate_rule_based_action_plan(context_good_car)
    assert plan2["overall_status"] == "good"
    assert len(plan2["items"]) == 6
    # Morning ventilation recommended
    assert any("Ventilation" in i["title"] or "cross-ventilation" in i["description"].lower() for i in plan2["items"])


# -------------------------------------------------------------
# 3. GET /api/planner/today Endpoint
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
def test_get_today_plan_creates_and_returns_plan(mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 138,
        "aqi_category": "Unhealthy for Sensitive Groups",
        "pm25": 52.0,
        "pm10": 110.0,
        "temperature": 29.5,
        "humidity": 45.0,
        "wind_speed": 7.2,
        "wind_compass": "NW",
        "weather_description": "Haze",
    }

    token_a = get_token(1, "aarav@pavitraair.org")
    headers = {"Authorization": f"Bearer {token_a}"}

    response = client.get("/api/planner/today", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    plan = data["data"]

    assert plan["user_id"] == 1
    assert plan["location_name"] == "Ahmedabad"
    assert plan["total_items"] == 6
    assert plan["completed_items"] == 0
    assert plan["completion_percentage"] == 0.0
    assert len(plan["items"]) == 6

    # Verify time slot groups
    morning_items = [item for item in plan["items"] if item["time_slot"] == "morning"]
    afternoon_items = [item for item in plan["items"] if item["time_slot"] == "afternoon"]
    evening_items = [item for item in plan["items"] if item["time_slot"] == "evening"]

    assert len(morning_items) == 2
    assert len(afternoon_items) == 2
    assert len(evening_items) == 2

    # Second GET should return the identical plan (same id)
    resp2 = client.get("/api/planner/today", headers=headers)
    assert resp2.status_code == 200
    assert resp2.json()["data"]["id"] == plan["id"]


# -------------------------------------------------------------
# 4. PATCH /api/planner/items/{item_id}
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
def test_toggle_action_item_progress_and_isolation(mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 115,
        "aqi_category": "Moderate",
        "pm25": 41.0,
        "pm10": 85.0,
        "temperature": 28.0,
        "humidity": 50.0,
        "wind_speed": 6.0,
        "wind_compass": "W",
        "weather_description": "Partly Cloudy",
    }

    token_a = get_token(1, "aarav@pavitraair.org")
    token_b = get_token(2, "priya@pavitraair.org")
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Fetch initial plan for User A
    init_resp = client.get("/api/planner/today", headers=headers_a)
    plan_a = init_resp.json()["data"]
    item_to_toggle = plan_a["items"][0]

    # Toggle item for User A -> True
    toggle_resp = client.patch(
        f"/api/planner/items/{item_to_toggle['id']}",
        json={"is_completed": True},
        headers=headers_a,
    )
    assert toggle_resp.status_code == 200
    updated_plan = toggle_resp.json()["data"]
    assert updated_plan["completed_items"] == 1
    assert round(updated_plan["completion_percentage"], 1) == 16.7

    # User B attempts to toggle User A's item -> Access Denied / Not Found (404)
    forbidden_resp = client.patch(
        f"/api/planner/items/{item_to_toggle['id']}",
        json={"is_completed": False},
        headers=headers_b,
    )
    assert forbidden_resp.status_code == 404

    # Toggle back to False for User A
    untoggle_resp = client.patch(
        f"/api/planner/items/{item_to_toggle['id']}",
        json={"is_completed": False},
        headers=headers_a,
    )
    assert untoggle_resp.status_code == 200
    assert untoggle_resp.json()["data"]["completed_items"] == 0
    assert untoggle_resp.json()["data"]["completion_percentage"] == 0.0


# -------------------------------------------------------------
# 5. POST /api/planner/generate (Regeneration)
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
def test_regenerate_plan(mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 180,
        "aqi_category": "Unhealthy",
        "pm25": 95.0,
        "pm10": 170.0,
        "temperature": 32.0,
        "humidity": 40.0,
        "wind_speed": 4.0,
        "wind_compass": "CALM",
        "weather_description": "Smog",
    }

    token_a = get_token(1, "aarav@pavitraair.org")
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # First generation
    client.get("/api/planner/today", headers=headers_a)

    # Force regeneration
    regen_resp = client.post("/api/planner/generate", headers=headers_a)
    assert regen_resp.status_code == 200
    data = regen_resp.json()
    assert data["success"] is True
    plan = data["data"]
    assert plan["overall_status"] == "unhealthy"
    assert plan["total_items"] == 6


# -------------------------------------------------------------
# 6. Gemini Generation & Fallback Handling
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=True)
@patch("app.services.ai.gemini_provider.GeminiProvider.generate_daily_action_plan")
def test_gemini_generation_success(mock_gemini, mock_is_cfg, mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Delhi",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "aqi": 210,
        "aqi_category": "Very Unhealthy",
        "pm25": 140.0,
        "pm10": 260.0,
        "temperature": 26.0,
        "humidity": 65.0,
        "wind_speed": 3.0,
        "wind_compass": "E",
        "weather_description": "Severe Smoke",
    }

    mock_gemini.return_value = {
        "summary": "AI Generated: Severe smog in Delhi requires strict exposure minimization.",
        "overall_status": "hazardous",
        "items": [
            {
                "time_slot": "morning",
                "title": "Cabin Air Recirculation & Filter Check",
                "description": "Drive with windows up and internal recirculation on.",
                "category": "commute",
                "priority": "high",
                "action": "Activate recirculation mode.",
                "timing_reason": "Morning temperature inversion concentrates pollutants at surface level.",
            },
            {
                "time_slot": "morning",
                "title": "Seal Windows During School Transit",
                "description": "Keep external doors sealed to protect vulnerable household members.",
                "category": "household",
                "priority": "high",
                "action": "Ensure windows remain tightly closed.",
                "timing_reason": "Vehicular rush hour causes sharp particulate spikes.",
            },
            {
                "time_slot": "afternoon",
                "title": "Stay Indoors in Filtered Workspace",
                "description": "Maintain indoor air filtration throughout the day.",
                "category": "indoor_air",
                "priority": "high",
                "action": "Run indoor air filters continuously.",
                "timing_reason": "Ambient PM2.5 remains hazardous despite sunlight.",
            },
            {
                "time_slot": "afternoon",
                "title": "Frequent Hydration Break",
                "description": "Soothe respiratory tract with warm liquids.",
                "category": "household",
                "priority": "medium",
                "action": "Drink warm water every hour.",
                "timing_reason": "Aids natural respiratory clearance.",
            },
            {
                "time_slot": "evening",
                "title": "Shift All Exercise Indoors",
                "description": "Avoid outdoor physical exertion under severe smog.",
                "category": "exercise",
                "priority": "high",
                "action": "Perform gentle indoor stretching.",
                "timing_reason": "Nocturnal boundary layer lowering concentrates toxins.",
            },
            {
                "time_slot": "evening",
                "title": "Pre-Run Bedroom HEPA Purifier",
                "description": "Turn on bedroom purifier 1 hour before sleep.",
                "category": "indoor_air",
                "priority": "high",
                "action": "Switch bedroom air purifier to high.",
                "timing_reason": "Assures a clean breathing environment during sleep recovery.",
            },
        ],
    }

    token_b = get_token(2, "priya@pavitraair.org")
    headers_b = {"Authorization": f"Bearer {token_b}"}

    resp = client.post("/api/planner/generate", headers=headers_b)
    assert resp.status_code == 200
    plan = resp.json()["data"]
    assert plan["generation_source"] == "gemini"
    assert "AI Generated" in plan["summary"]
    assert plan["overall_status"] == "hazardous"
    assert len(plan["items"]) == 6


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=True)
@patch(
    "app.services.ai.gemini_provider.GeminiProvider.generate_daily_action_plan",
    side_effect=Exception("API Quota Exceeded"),
)
def test_gemini_failure_transparent_fallback(mock_gemini, mock_is_cfg, mock_fetch_env):
    """When Gemini throws an error, engine transparently falls back to rule-based without breaking."""
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 125,
        "aqi_category": "Moderate",
        "pm25": 45.0,
        "pm10": 90.0,
        "temperature": 30.0,
        "humidity": 40.0,
        "wind_speed": 5.0,
        "wind_compass": "W",
        "weather_description": "Clear",
    }

    token_a = get_token(1, "aarav@pavitraair.org")
    headers_a = {"Authorization": f"Bearer {token_a}"}

    resp = client.post("/api/planner/generate", headers=headers_a)
    assert resp.status_code == 200
    plan = resp.json()["data"]
    assert plan["generation_source"] == "rule_based_fallback"
    assert len(plan["items"]) == 6


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
def test_planner_generate_i18n_headers(mock_fetch_env):
    """Verify daily action planner generate endpoint respects Accept-Language header."""
    from app.i18n import verify_language_script

    mock_fetch_env.return_value = {
        "location": "Delhi",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "aqi": 180,
        "aqi_category": "Unhealthy",
        "pm25": 95.0,
        "pm10": 150.0,
        "temperature": 20.0,
        "humidity": 50.0,
        "wind_speed": 4.0,
        "wind_compass": "NW",
        "weather_description": "Haze",
    }
    token = get_token(1, "aarav@pavitraair.org")
    resp_hi = client.post(
        "/api/planner/generate", headers={"Authorization": f"Bearer {token}", "Accept-Language": "hi"}
    )
    assert resp_hi.status_code == 200
    data_hi = resp_hi.json()["data"]
    assert verify_language_script(data_hi["summary"], "hi") is True

    resp_gu = client.post(
        "/api/planner/generate", headers={"Authorization": f"Bearer {token}", "Accept-Language": "gu"}
    )
    assert resp_gu.status_code == 200
    data_gu = resp_gu.json()["data"]
    assert verify_language_script(data_gu["summary"], "gu") is True
