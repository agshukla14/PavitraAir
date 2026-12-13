from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app
from app.models.indoor import IndoorActionItem, IndoorGuidancePlan
from app.models.user import HouseholdMember, LifestylePreference, User, UserProfile
from app.services.indoor.indoor_engine import SAFETY_DISCLOSURE_TEXT, generate_rule_based_indoor_guidance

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
    db.query(IndoorActionItem).delete()
    db.query(IndoorGuidancePlan).delete()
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


def get_token(user_id: int) -> str:
    return create_access_token(user_id)


# -------------------------------------------------------------
# 1. Unauthenticated Security Tests
# -------------------------------------------------------------


def test_indoor_unauthenticated_requests_blocked():
    """Verify all indoor endpoints require authentication."""
    r1 = client.get("/api/indoor/guidance")
    assert r1.status_code == 401

    r2 = client.post("/api/indoor/refresh")
    assert r2.status_code == 401

    r3 = client.patch("/api/indoor/items/1", json={"is_completed": True})
    assert r3.status_code == 401


# -------------------------------------------------------------
# 2. Rule-Based Ventilation & Safety Thresholds
# -------------------------------------------------------------


def test_ventilation_status_thresholds_and_safety_guardrails():
    """Verify ventilation thresholds strictly adhere to scientific clean air rules."""
    # Case 1: Healthy Good air quality (AQI <= 50, PM2.5 <= 12)
    good_ctx = {
        "environmental": {"aqi": 38, "pm25": 8.0, "location": "Mysuru"},
        "lifestyle": {"has_air_purifier": False},
        "household": {"has_vulnerable_members": False},
        "profile": {"city": "Mysuru"},
    }
    good_plan = generate_rule_based_indoor_guidance(good_ctx)
    assert good_plan["ventilation_status"] == "Brief Cross-Ventilation Window"
    assert "Safe for natural cross-ventilation" in good_plan["ventilation_summary"]

    # Case 2: Unhealthy outdoor air (AQI 145, PM2.5 58) -> MUST NOT recommend opening windows
    unhealthy_ctx = {
        "environmental": {"aqi": 145, "pm25": 58.0, "location": "Ahmedabad"},
        "lifestyle": {"has_air_purifier": False},
        "household": {"has_vulnerable_members": True},
        "profile": {"city": "Ahmedabad"},
    }
    unhealthy_plan = generate_rule_based_indoor_guidance(unhealthy_ctx)
    assert unhealthy_plan["ventilation_status"] == "Keep Sealed"
    assert "firmly closed" in unhealthy_plan["ventilation_summary"].lower()

    # Case 3: Severe/Hazardous air (AQI 220, PM2.5 150) -> Purifier Recirculation Mode
    severe_ctx = {
        "environmental": {"aqi": 220, "pm25": 150.0, "location": "Delhi"},
        "lifestyle": {"has_air_purifier": True},
        "household": {"has_vulnerable_members": True},
        "profile": {"city": "Delhi"},
    }
    severe_plan = generate_rule_based_indoor_guidance(severe_ctx)
    assert severe_plan["ventilation_status"] == "Purifier Recirculation Mode"
    assert "seal" in severe_plan["ventilation_summary"].lower()

    # Verify modeled guidance safety disclosure
    assert "Modeled guidance derived from outdoor atmospheric telemetry" in severe_plan["safety_disclosure"]
    assert "does not assume physical indoor hardware sensors" in severe_plan["safety_disclosure"]


def test_purifier_ownership_personalization():
    """Verify distinct purifier vs non-purifier guidance across zones."""
    # User with Air Purifier
    purifier_ctx = {
        "environmental": {"aqi": 130, "pm25": 48.0, "location": "Delhi"},
        "lifestyle": {"has_air_purifier": True},
        "household": {"has_vulnerable_members": True},
        "profile": {"city": "Delhi"},
    }
    plan_with_purifier = generate_rule_based_indoor_guidance(purifier_ctx)
    assert "HEPA" in plan_with_purifier["purifier_strategy_summary"]
    bedroom_item = [i for i in plan_with_purifier["items"] if i["zone"] == "bedroom"][0]
    assert "HEPA Purifier" in bedroom_item["title"]

    # User without Air Purifier
    no_purifier_ctx = {
        "environmental": {"aqi": 130, "pm25": 48.0, "location": "Ahmedabad"},
        "lifestyle": {"has_air_purifier": False},
        "household": {"has_vulnerable_members": True},
        "profile": {"city": "Ahmedabad"},
    }
    plan_no_purifier = generate_rule_based_indoor_guidance(no_purifier_ctx)
    assert "clean-room sleep sanctuary" in plan_no_purifier["purifier_strategy_summary"].lower()
    bedroom_item_no_purifier = [i for i in plan_no_purifier["items"] if i["zone"] == "bedroom"][0]
    assert "Sleeping Sanctuary" in bedroom_item_no_purifier["title"]
    assert (
        "damp towel" in bedroom_item_no_purifier["action"].lower()
        or "latch" in bedroom_item_no_purifier["action"].lower()
    )

    # All 4 zones covered
    zones = {i["zone"] for i in plan_no_purifier["items"]}
    assert zones == {"kitchen", "bedroom", "living_area", "cleaning"}


# -------------------------------------------------------------
# 3. GET /api/indoor/guidance Endpoint
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=False)
def test_get_indoor_guidance_creates_and_persists_plan(mock_is_cfg, mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 128,
        "aqi_category": "Unhealthy for Sensitive Groups",
        "pm25": 46.0,
        "pm10": 98.0,
        "temperature": 30.0,
        "humidity": 42.0,
        "wind_speed": 6.5,
        "wind_compass": "W",
        "weather_description": "Haze",
    }

    token_a = get_token(1)
    headers = {"Authorization": f"Bearer {token_a}"}

    response = client.get("/api/indoor/guidance", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    plan = data["data"]

    assert plan["user_id"] == 1
    assert plan["location_name"] == "Ahmedabad"
    assert plan["ventilation_status"] == "Keep Sealed"
    assert len(plan["items"]) == 4
    assert plan["completed_items"] == 0
    assert plan["completion_percentage"] == 0.0
    assert "Modeled guidance" in plan["safety_disclosure"]

    # Repeated GET returns existing persisted plan id
    resp2 = client.get("/api/indoor/guidance", headers=headers)
    assert resp2.status_code == 200
    assert resp2.json()["data"]["id"] == plan["id"]


# -------------------------------------------------------------
# 4. PATCH /api/indoor/items/{item_id} (Toggle & Isolation)
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=False)
def test_toggle_indoor_action_item_and_user_isolation(mock_is_cfg, mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 110,
        "aqi_category": "Moderate",
        "pm25": 39.0,
        "pm10": 80.0,
        "temperature": 29.0,
        "humidity": 45.0,
        "wind_speed": 5.0,
        "wind_compass": "NW",
        "weather_description": "Clear",
    }

    token_a = get_token(1)
    token_b = get_token(2)
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Fetch initial plan for User A
    init_resp = client.get("/api/indoor/guidance", headers=headers_a)
    plan_a = init_resp.json()["data"]
    item_to_toggle = plan_a["items"][0]

    # User A toggles item -> completed: True
    patch_resp = client.patch(
        f"/api/indoor/items/{item_to_toggle['id']}",
        json={"is_completed": True},
        headers=headers_a,
    )
    assert patch_resp.status_code == 200
    updated_plan = patch_resp.json()["data"]
    assert updated_plan["completed_items"] == 1
    assert round(updated_plan["completion_percentage"], 1) == 25.0

    # User B attempts to toggle User A's item -> 404 access denied
    forbidden_resp = client.patch(
        f"/api/indoor/items/{item_to_toggle['id']}",
        json={"is_completed": False},
        headers=headers_b,
    )
    assert forbidden_resp.status_code == 404


# -------------------------------------------------------------
# 5. POST /api/indoor/refresh Endpoint
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=False)
def test_refresh_indoor_guidance(mock_is_cfg, mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 160,
        "aqi_category": "Unhealthy",
        "pm25": 78.0,
        "pm10": 140.0,
        "temperature": 31.0,
        "humidity": 38.0,
        "wind_speed": 4.0,
        "wind_compass": "CALM",
        "weather_description": "Smog",
    }

    token_a = get_token(1)
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # First load
    client.get("/api/indoor/guidance", headers=headers_a)

    # Refresh
    refresh_resp = client.post("/api/indoor/refresh", headers=headers_a)
    assert refresh_resp.status_code == 200
    data = refresh_resp.json()
    assert data["success"] is True
    plan = data["data"]
    assert plan["ventilation_status"] == "Purifier Recirculation Mode"
    assert len(plan["items"]) == 4


# -------------------------------------------------------------
# 6. Gemini Generation & Fallback Handling
# -------------------------------------------------------------


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=True)
@patch("app.services.ai.gemini_provider.GeminiProvider.generate_indoor_guidance")
def test_gemini_indoor_generation_success(mock_gemini, mock_is_cfg, mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Delhi",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "aqi": 215,
        "aqi_category": "Very Unhealthy",
        "pm25": 145.0,
        "pm10": 265.0,
        "temperature": 25.0,
        "humidity": 68.0,
        "wind_speed": 3.0,
        "wind_compass": "E",
        "weather_description": "Severe Smoke",
    }

    mock_gemini.return_value = {
        "ventilation_status": "Purifier Recirculation Mode",
        "ventilation_summary": "Severe smog in Delhi requires strictly sealing building perimeter.",
        "purifier_strategy_summary": "Run True HEPA purifier continuously on maximum recirculating speed.",
        "overall_status": "hazardous",
        "safety_disclosure": SAFETY_DISCLOSURE_TEXT,
        "items": [
            {
                "zone": "kitchen",
                "title": "Continuous Range Hood Extraction",
                "description": "Prevent high-heat cooking fumes from spreading into sleeping areas.",
                "action": "Cover pans and vent air outside.",
                "rationale": "Cooking without lids releases ultrafine oil droplets.",
                "priority": "high",
            },
            {
                "zone": "bedroom",
                "title": "Nighttime HEPA Sleep Mode",
                "description": "Keep bedroom sealed and filtered.",
                "action": "Operate HEPA filter near headrest.",
                "rationale": "Allows alveolar recovery in sub-10 µg/m³ PM2.5 air.",
                "priority": "high",
            },
            {
                "zone": "living_area",
                "title": "Double Entryway Trap",
                "description": "Prevent outdoor dust from entering central living zones.",
                "action": "Remove outdoor shoes immediately.",
                "rationale": "60% of coarse dust is tracked in on soles.",
                "priority": "medium",
            },
            {
                "zone": "cleaning",
                "title": "Moist Microfiber Wiping Only",
                "description": "Never dry sweep during hazardous smog inversions.",
                "action": "Use damp mop on all floors.",
                "rationale": "Prevents resuspension of settled PM2.5.",
                "priority": "high",
            },
        ],
    }

    token_b = get_token(2)
    headers_b = {"Authorization": f"Bearer {token_b}"}

    resp = client.post("/api/indoor/refresh", headers=headers_b)
    assert resp.status_code == 200
    plan = resp.json()["data"]
    assert plan["generation_source"] == "gemini"
    assert plan["ventilation_status"] == "Purifier Recirculation Mode"
    assert len(plan["items"]) == 4


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=True)
@patch(
    "app.services.ai.gemini_provider.GeminiProvider.generate_indoor_guidance", side_effect=Exception("Gemini Offline")
)
def test_gemini_indoor_failure_transparent_fallback(mock_gemini, mock_is_cfg, mock_fetch_env):
    mock_fetch_env.return_value = {
        "location": "Ahmedabad",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "aqi": 115,
        "aqi_category": "Moderate",
        "pm25": 41.0,
        "pm10": 85.0,
        "temperature": 28.0,
        "humidity": 48.0,
        "wind_speed": 5.5,
        "wind_compass": "W",
        "weather_description": "Partly Cloudy",
    }

    token_a = get_token(1)
    headers_a = {"Authorization": f"Bearer {token_a}"}

    resp = client.post("/api/indoor/refresh", headers=headers_a)
    assert resp.status_code == 200
    plan = resp.json()["data"]
    assert plan["generation_source"] == "rule_based_fallback"
    assert len(plan["items"]) == 4


@patch("app.services.recommendations.recommendation_context._fetch_city_environmental_data")
@patch("app.services.ai.gemini_provider.GeminiProvider.is_configured", return_value=True)
@patch("app.services.ai.gemini_provider.GeminiProvider.generate_indoor_guidance")
def test_gemini_safety_override_at_hazardous_aqi(mock_gemini, mock_is_cfg, mock_fetch_env):
    """Ensure permissive Gemini status at AQI 250 is deterministically overridden."""
    mock_fetch_env.return_value = {
        "location": "Delhi",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "aqi": 250,
        "aqi_category": "Very Unhealthy",
        "pm25": 180.0,
        "pm10": 320.0,
        "temperature": 26.0,
        "humidity": 60.0,
        "wind_speed": 3.0,
        "wind_compass": "CALM",
        "weather_description": "Severe Smog",
    }
    # Unsafe Gemini output recommending opening windows at AQI 250
    mock_gemini.return_value = {
        "ventilation_status": "Brief Cross-Ventilation Window",
        "ventilation_summary": "Open opposite windows for 15 minutes to freshen indoor room air.",
        "purifier_strategy_summary": "Run purifier when available.",
        "overall_status": "hazardous",
        "safety_disclosure": SAFETY_DISCLOSURE_TEXT,
        "items": [
            {
                "zone": "kitchen",
                "title": "Kitchen hood",
                "description": "Run hood",
                "action": "Turn on",
                "rationale": "Exhaust",
                "priority": "high",
            },
            {
                "zone": "bedroom",
                "title": "Bedroom sealing",
                "description": "Seal bedroom",
                "action": "Seal",
                "rationale": "Protection",
                "priority": "high",
            },
            {
                "zone": "living_area",
                "title": "Living area",
                "description": "Living barrier",
                "action": "Barrier",
                "rationale": "Dust",
                "priority": "medium",
            },
            {
                "zone": "cleaning",
                "title": "Moist mopping",
                "description": "Mopping",
                "action": "Mop",
                "rationale": "Clean",
                "priority": "high",
            },
        ],
    }

    token_b = get_token(2)
    headers_b = {"Authorization": f"Bearer {token_b}"}

    resp = client.post("/api/indoor/refresh", headers=headers_b)
    assert resp.status_code == 200
    plan = resp.json()["data"]

    # Assert ventilation status is NOT permissive
    assert plan["ventilation_status"] != "Brief Cross-Ventilation Window"
    assert plan["ventilation_status"] != "Open for Cross-Ventilation"
    assert plan["ventilation_status"] == "Purifier Recirculation Mode"
    assert "seal" in plan["ventilation_summary"].lower() or "recirculation" in plan["ventilation_summary"].lower()


@pytest.mark.parametrize(
    "aqi,pm25,ai_status,expected_status,should_override",
    [
        (45, 10.0, "Brief Cross-Ventilation Window", "Brief Cross-Ventilation Window", False),
        (80, 25.0, "Brief Cross-Ventilation Window", "Controlled Midday Ventilation Window", True),
        (120, 40.0, "Brief Cross-Ventilation Window", "Keep Sealed", True),
        (120, 40.0, "Controlled Midday Ventilation Window", "Keep Sealed", True),
        (250, 180.0, "Brief Cross-Ventilation Window", "Purifier Recirculation Mode", True),
        (250, 180.0, "Keep Sealed", "Purifier Recirculation Mode", True),
        (250, 180.0, "Purifier Recirculation Mode", "Purifier Recirculation Mode", False),
    ],
)
def test_safety_override_boundary_conditions(aqi, pm25, ai_status, expected_status, should_override):
    """Verify deterministic safety overrides across AQI and PM2.5 thresholds."""
    from app.services.indoor.indoor_engine import normalize_and_validate_indoor_ai_plan

    ctx = {
        "environmental": {"aqi": aqi, "pm25": pm25, "location": "Delhi"},
        "profile": {"city": "Delhi"},
    }
    raw_ai_plan = {
        "ventilation_status": ai_status,
        "ventilation_summary": "AI advisory text",
        "items": [
            {"zone": "kitchen", "title": "Kitchen action", "description": "Desc 1"},
            {"zone": "bedroom", "title": "Bedroom action", "description": "Desc 2"},
            {"zone": "living_area", "title": "Living action", "description": "Desc 3"},
            {"zone": "cleaning", "title": "Cleaning action", "description": "Desc 4"},
        ],
    }
    validated, override_applied = normalize_and_validate_indoor_ai_plan(raw_ai_plan, ctx)
    assert validated is not None
    assert validated["ventilation_status"] == expected_status
    assert override_applied == should_override


def test_indoor_guidance_i18n_headers():
    """Verify indoor guidance endpoint respects Accept-Language header."""
    from app.i18n import verify_language_script

    user_token = create_access_token(subject="1")
    resp_hi = client.get(
        "/api/indoor/guidance?latitude=28.6139&longitude=77.2090",
        headers={"Authorization": f"Bearer {user_token}", "Accept-Language": "hi"},
    )
    assert resp_hi.status_code == 200
    data_hi = resp_hi.json()["data"]
    assert verify_language_script(data_hi["ventilation_status"], "hi") is True

    resp_gu = client.get(
        "/api/indoor/guidance?latitude=28.6139&longitude=77.2090",
        headers={"Authorization": f"Bearer {user_token}", "Accept-Language": "gu"},
    )
    assert resp_gu.status_code == 200
    data_gu = resp_gu.json()["data"]
    assert verify_language_script(data_gu["ventilation_status"], "gu") is True
