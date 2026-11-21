import pytest
import json
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app
from app.models.user import User, UserProfile, HouseholdMember, LifestylePreference
from app.models.recommendation import RecommendationRecord
from app.services.recommendation_engine import recommendation_engine
from app.schemas.recommendation import (
    PersonalizedRecommendationsResponse,
    RecommendationItem,
    DataContext,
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
    db.query(HouseholdMember).delete()
    db.query(LifestylePreference).delete()
    db.query(UserProfile).delete()
    db.query(RecommendationRecord).delete()
    db.query(User).delete()
    db.commit()

    # User A: Two-wheeler commuter with children in Ahmedabad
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
        household_size=3,
        onboarding_completed=True,
    )
    hh_a = HouseholdMember(
        user_id=user_a.id,
        children_count=1,
        teenagers_count=0,
        adults_count=2,
        elderly_count=0,
    )
    ls_a = LifestylePreference(
        user_id=user_a.id,
        occupation="Working professional",
        transportation_method="Two-wheeler",
        commute_distance="10–20 km",
        commute_time="Morning rush (7–10 AM)",
        has_air_purifier=True,
    )
    db.add_all([profile_a, hh_a, ls_a])

    # User B: Remote worker, living alone, no purifier in New Delhi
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
        city="New Delhi",
        state="Delhi",
        latitude=28.6139,
        longitude=77.2090,
        household_size=1,
        onboarding_completed=True,
    )
    hh_b = HouseholdMember(
        user_id=user_b.id,
        children_count=0,
        teenagers_count=0,
        adults_count=1,
        elderly_count=0,
    )
    ls_b = LifestylePreference(
        user_id=user_b.id,
        occupation="Work from home",
        transportation_method="Walking",
        commute_distance="Below 5 km",
        has_air_purifier=False,
    )
    db.add_all([profile_b, hh_b, ls_b])

    db.commit()
    db.close()


# -------------------------------------------------------------
# 1. Authentication & Security Tests
# -------------------------------------------------------------

def test_unauthenticated_requests_rejected():
    # Attempting to fetch recommendations without token
    resp = client.get("/api/recommendations/personalized")
    assert resp.status_code == 401

    # Attempting to fetch history without token
    resp_hist = client.get("/api/recommendations/history")
    assert resp_hist.status_code == 401

    # Attempting to chat without token
    resp_chat = client.post("/api/recommendations/chat", json={"message": "Is it safe outside?"})
    assert resp_chat.status_code == 401


def test_provider_status_does_not_expose_secrets():
    resp = client.get("/api/recommendations/status")
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "provider" in data
    assert "model" in data
    assert "fallback_available" in data
    assert data["fallback_available"] is True
    # Ensure sensitive fields are never in status
    assert "api_key" not in str(data).lower()
    assert "secret" not in str(data).lower()


# -------------------------------------------------------------
# 2. Personalized Recommendation Logic Tests
# -------------------------------------------------------------

def test_authenticated_user_receives_personalized_recommendations():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    resp = client.get("/api/recommendations/personalized", headers=headers)
    assert resp.status_code == 200
    data = resp.json()["data"]

    assert "summary" in data
    assert "recommendations" in data
    assert len(data["recommendations"]) >= 3
    assert len(data["recommendations"]) <= 5
    assert data["generation_source"] in ["gemini", "rule_based_fallback"]
    assert data["data_context"]["aqi_standard"] == "US AQI (EPA Breakpoints)"

    # Verify user A's specific lifestyle parameters are reflected
    recs = data["recommendations"]
    two_wheeler_rec = any("two-wheeler" in r["personalization"].lower() or "two-wheeler" in r["action"].lower() for r in recs)
    children_or_purifier_rec = any("child" in r["personalization"].lower() or "purifier" in r["personalization"].lower() for r in recs)

    assert two_wheeler_rec or children_or_purifier_rec


def test_user_profile_isolation():
    """Ensure User A and User B receive distinctly personalized recommendations."""
    token_a = create_access_token(subject=1)
    token_b = create_access_token(subject=2)

    resp_a = client.get("/api/recommendations/personalized", headers={"Authorization": f"Bearer {token_a}"})
    resp_b = client.get("/api/recommendations/personalized", headers={"Authorization": f"Bearer {token_b}"})

    data_a = resp_a.json()["data"]
    data_b = resp_b.json()["data"]

    # User A is in Ahmedabad with a two-wheeler and children
    assert data_a["data_context"]["location"] == "Ahmedabad"

    # User B is in New Delhi, working from home
    assert data_b["data_context"]["location"] == "New Delhi"
    assert data_a["summary"] != data_b["summary"]


def test_recommendation_history_persistence():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    # Generate a recommendation
    client.get("/api/recommendations/personalized", headers=headers)

    # Fetch history
    hist_resp = client.get("/api/recommendations/history", headers=headers)
    assert hist_resp.status_code == 200
    history = hist_resp.json()["data"]
    assert len(history) >= 1
    assert history[0]["user_id"] == 1
    assert len(history[0]["recommendations"]) >= 3


# -------------------------------------------------------------
# 3. AI Provider Success, Timeout, & Fallback Tests
# -------------------------------------------------------------

@pytest.mark.anyio
async def test_ai_provider_success_mock():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    mock_ai_response = PersonalizedRecommendationsResponse(
        summary="Gemini AI personalized assessment: Exercise caution during morning transit.",
        overall_status="sensitive",
        recommendations=[
            RecommendationItem(
                id="rec_mock_1",
                title="Use N95 on two-wheeler commute",
                description="Fine particulates in Ahmedabad trigger respiratory irritation.",
                category="transportation",
                priority="high",
                action="Put on an N95 mask before starting your morning commute.",
                reason="Roadside PM2.5 levels peak during morning inversions.",
                personalization="You commute via two-wheeler for 10-20 km.",
                environmental_context="US AQI 135.",
                difficulty="easy",
                expected_benefit="Filters inhaled particulate mass.",
                time_period="Morning commute",
            ),
            RecommendationItem(
                id="rec_mock_2",
                title="Keep HEPA purifier running in nursery",
                description="Children have developing airways vulnerable to fine smoke.",
                category="household_protection",
                priority="high",
                action="Close bedroom windows and keep air purifier on medium.",
                reason="Protects 1 child in household from indoor particulate accumulation.",
                personalization="Household demographic indicates 1 young child.",
                environmental_context="PM2.5 elevated.",
                difficulty="easy",
                expected_benefit="Lowers indoor particle density.",
                time_period="Continuous",
            ),
            RecommendationItem(
                id="rec_mock_3",
                title="Consolidate errands to reduce travel",
                description="Combine grocery runs to avoid multiple exposure trips.",
                category="sustainable_living",
                priority="low",
                action="Plan weekly errands in a single trip.",
                reason="Lowers total transit exposure.",
                personalization="Supports your sustainability goals.",
                environmental_context="Favorable midday window.",
                difficulty="easy",
                expected_benefit="Reduces cumulative road exposure.",
                time_period="Weekend",
            ),
        ],
        generation_source="gemini",
        data_context=DataContext(
            location="Ahmedabad",
            aqi=135,
            aqi_category="Unhealthy for Sensitive Groups",
            pm25=48.2,
            pm10=70.1,
            generated_at="2026-11-19T10:00:00Z",
        ),
        limitations=["AI model estimate."],
    )

    with patch.object(
        recommendation_engine.ai_provider,
        "is_configured",
        return_value=True,
    ), patch.object(
        recommendation_engine.ai_provider,
        "generate_recommendations",
        new_callable=AsyncMock,
        return_value=mock_ai_response,
    ):
        resp = client.get("/api/recommendations/personalized", headers=headers)
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["generation_source"] == "gemini"
        assert "Gemini AI personalized assessment" in data["summary"]
        assert len(data["recommendations"]) == 3


@pytest.mark.anyio
async def test_ai_provider_timeout_falls_back_cleanly():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    # Simulate timeout in AI provider
    with patch.object(
        recommendation_engine.ai_provider,
        "is_configured",
        return_value=True,
    ), patch.object(
        recommendation_engine.ai_provider,
        "generate_recommendations",
        new_callable=AsyncMock,
        side_effect=TimeoutError("Request timed out after 12.0s"),
    ):
        resp = client.get("/api/recommendations/personalized", headers=headers)
        assert resp.status_code == 200
        data = resp.json()["data"]
        # Must fall back gracefully to rule_based_fallback without error
        assert data["generation_source"] == "rule_based_fallback"
        assert len(data["recommendations"]) >= 3


@pytest.mark.anyio
async def test_ai_provider_rate_limit_and_invalid_json_fallback():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    # Simulate Rate Limit (429) or invalid JSON syntax from provider
    with patch.object(
        recommendation_engine.ai_provider,
        "is_configured",
        return_value=True,
    ), patch.object(
        recommendation_engine.ai_provider,
        "generate_recommendations",
        new_callable=AsyncMock,
        side_effect=ValueError("Invalid JSON output from model"),
    ):
        resp = client.get("/api/recommendations/personalized", headers=headers)
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["generation_source"] == "rule_based_fallback"
        assert len(data["recommendations"]) >= 3


# -------------------------------------------------------------
# 4. Air Quality Assistant Chat Endpoint Tests
# -------------------------------------------------------------

def test_chat_endpoint_uses_user_context():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    # Ask about exercise
    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "Can I go for an outdoor jog this morning?"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "reply" in data
    assert "Ahmedabad" in data["reply"] or "Ahmedabad" in str(data["context_used"])
    assert data["generation_source"] in ["gemini", "rule_based_fallback"]
    assert data["context_used"]["location"] == "Ahmedabad"

    # Ask about kids
    resp_kids = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "How should I protect my children today?"},
    )
    assert resp_kids.status_code == 200
    reply_kids = resp_kids.json()["data"]["reply"]
    assert "child" in reply_kids.lower()


def test_chat_direct_answers_user_question_without_profile_dump():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    # Ask the exact prompt from user report: "How can I reduce my exposure to pollution?"
    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "How can I reduce my exposure to pollution?"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    reply = data["reply"]

    # 1. Direct answer first: should directly address exposure reduction
    assert not reply.startswith("Hello Aarav")
    assert not reply.startswith("Hello!")
    assert "reduce" in reply[:200].lower() or "exposure" in reply[:200].lower()

    # 2. Structured recommendations or contextual response
    if data.get("generation_source") == "gemini":
        assert any(term in reply.lower() for term in ["purifier", "mask", "filter", "exposure", "reduce", "hepa", "commute", "clean", "outdoor", "windows"])
    else:
        assert "Action" in reply
        assert "Why it matters" in reply
        assert "Personalization" in reply

    # 3. Environmental context and safety notice present
    assert "Environmental Context" in reply or "US AQI" in reply
    assert "Preventive lifestyle" in reply or "Safety Notice" in reply


def test_chat_profile_aware_responses_for_distinct_users():
    token_a = create_access_token(subject=1)  # Two-wheeler, has children, purifier
    token_b = create_access_token(subject=2)  # Walking, living alone, no purifier

    # User A asks about commute
    resp_a = client.post(
        "/api/recommendations/chat",
        headers={"Authorization": f"Bearer {token_a}"},
        json={"message": "What should I do during my daily commute?"},
    )
    assert resp_a.status_code == 200
    reply_a = resp_a.json()["data"]["reply"]
    assert "two-wheeler" in reply_a.lower() or "n95" in reply_a.lower()

    # User B asks about indoor air
    resp_b = client.post(
        "/api/recommendations/chat",
        headers={"Authorization": f"Bearer {token_b}"},
        json={"message": "How should I maintain clean indoor air at home?"},
    )
    assert resp_b.status_code == 200
    reply_b = resp_b.json()["data"]["reply"]
    # User B has no purifier: should address lack of purifier and indoor source control
    assert any(p in reply_b.lower() for p in ["not currently equipped", "no air purifier", "does not have an air purifier", "not have an air purifier", "combustion", "hepa"])


def test_chat_different_question_categories():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    # Category 1: Indoor air quality
    resp_indoor = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "How do I optimize indoor air quality and purifier settings?"},
    )
    assert resp_indoor.status_code == 200
    assert "indoor" in resp_indoor.json()["data"]["reply"].lower()
    assert any(term in resp_indoor.json()["data"]["reply"].lower() for term in ["ventilation", "purifier", "filter", "hepa", "fan", "air"])

    # Category 2: Outdoor exercise
    resp_exercise = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "Is it safe to go for an outdoor jog in the morning?"},
    )
    assert resp_exercise.status_code == 200
    assert "exercise" in resp_exercise.json()["data"]["reply"].lower() or "jog" in resp_exercise.json()["data"]["reply"].lower()
    assert "breathing" in resp_exercise.json()["data"]["reply"].lower() or "cardio" in resp_exercise.json()["data"]["reply"].lower()

    # Category 3: Family and children
    resp_family = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "What precautions should I take for my children and elderly family?"},
    )
    assert resp_family.status_code == 200
    assert "child" in resp_family.json()["data"]["reply"].lower()


def test_chat_fallback_generation_when_gemini_unavailable():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    with patch.object(recommendation_engine.ai_provider, "is_configured", return_value=False):
        resp = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "How can I reduce my exposure to pollution today?"},
        )
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["generation_source"] == "rule_based_fallback"
        assert "Key Recommendations:" in data["reply"]
        assert "Action" in data["reply"]
        assert "Personalization" in data["reply"]
        assert "Safety Notice" in data["reply"]


def test_chat_handles_missing_environmental_data_gracefully():
    token_a = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token_a}"}

    # Simulate environment where live atmospheric services return None or are missing
    with patch(
        "app.services.recommendation_context.AirQualityService.get_current_air_quality",
        new_callable=AsyncMock,
        return_value={"location": "TestCity", "aqi": None, "category": "Data Unavailable", "pm25": None},
    ), patch(
        "app.services.recommendation_context.WeatherService.get_current_weather",
        new_callable=AsyncMock,
        return_value={"temperature": None, "wind_speed": None, "weather_description": "Unknown"},
    ), patch.object(recommendation_engine.ai_provider, "is_configured", return_value=False):
        resp = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "How can I reduce my exposure to pollution?"},
        )
        assert resp.status_code == 200
        reply = resp.json()["data"]["reply"]
        # Must not crash, must not invent fake numbers, and must state telemetry is unavailable
        assert "unavailable" in reply.lower()
        assert "Action" in reply
        assert "Personalization" in reply


def test_chat_unseen_natural_language_queries():
    """Verify that arbitrary naturally phrased questions receive direct, accurate answers without profile regurgitation."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    queries = [
        ("How can I protect myself while travelling to college?", ["transit", "commute", "respirat", "mask", "n95"]),
        ("My room faces a busy road. What can I do?", ["road", "street", "seal", "window", "infiltrat", "barrier"]),
        ("Is opening my windows a good idea right now?", ["window", "air", "ventil", "aqi", "shut", "open"]),
        ("Why is PM2.5 dangerous?", ["pm2.5", "micro", "bloodstream", "alveol", "lung", "particul"]),
        ("What should I change in my daily routine?", ["routine", "peak", "schedule", "shift", "indoor"]),
        ("How can I protect elderly members of my family?", ["elderly", "senior", "indoor", "cardiovascular", "vulnerab"]),
        ("I don't have an air purifier. What alternatives do I have?", ["purifier", "wet mop", "source", "ventil", "box fan", "exhaust"]),
        ("Should I go cycling this evening?", ["cycl", "exercise", "aerobic", "inhal", "exert", "aqi"]),
        ("Why is the AQI high even though the weather is pleasant?", ["inversion", "stagnat", "pleasant", "trap", "particul", "clear"]),
    ]

    for question, expected_keywords in queries:
        resp = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": question},
        )
        assert resp.status_code == 200, f"Query '{question}' failed with status {resp.status_code}"
        data = resp.json()["data"]
        reply = data["reply"]

        # Ensure no raw profile summary regurgitation
        assert not reply.startswith("Hello Aarav"), f"Regurgitated profile greeting on '{question}'"
        assert not reply.startswith("Hello! Here is the latest"), f"Regurgitated generic fallback on '{question}'"

        # Check semantic relevance: at least one expected keyword appears
        lower_reply = reply.lower()
        matched = any(kw.lower() in lower_reply for kw in expected_keywords)
        assert matched, f"Query '{question}' did not contain any expected keywords: {expected_keywords}. Got:\n{reply[:300]}"


def test_chat_multi_turn_followup_continuity():
    """Verify multi-turn conversations maintain context across follow-up turns."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    turn1_msg = "How can I improve indoor air quality?"
    turn1_resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": turn1_msg},
    )
    assert turn1_resp.status_code == 200
    turn1_reply = turn1_resp.json()["data"]["reply"]

    # Turn 2: Follow-up question referencing turn 1
    history = [
        {"role": "user", "content": turn1_msg},
        {"role": "model", "content": turn1_reply},
    ]
    turn2_resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={
            "message": "What if I don't have an air purifier?",
            "history": history,
        },
    )
    assert turn2_resp.status_code == 200
    turn2_reply = turn2_resp.json()["data"]["reply"]

    # Must directly answer alternatives without generic greeting or resetting context
    assert not turn2_reply.startswith("Hello Aarav")
    assert any(term in turn2_reply.lower() for term in ["purifier", "alternative", "wet mop", "source", "ventilation"])


def test_chat_out_of_domain_query_handling():
    """Verify out-of-domain queries are politely redirected without hallucinating or crashing."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "What is the capital of France?"},
    )
    assert resp.status_code == 200
    reply = resp.json()["data"]["reply"]

    # Must acknowledge domain scope
    assert any(term in reply.lower() for term in ["air quality", "environmental health", "pavitraair", "sustainable"])


def test_chat_gemini_exception_falls_back_gracefully():
    """Verify that an unexpected exception from Gemini falls back to the rule-based fallback smoothly."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    with patch.object(
        recommendation_engine.ai_provider,
        "is_configured",
        return_value=True,
    ), patch.object(
        recommendation_engine.ai_provider,
        "generate_chat_response",
        side_effect=RuntimeError("Google Gemini API network timeout"),
    ):
        resp = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "How can I reduce my exposure to pollution?"},
        )
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["generation_source"] == "rule_based_fallback"
        assert "reduce" in data["reply"].lower() or "exposure" in data["reply"].lower()


# =====================================================================
# MANDATORY OVERHAUL TESTS (TESTS 1 - 10)
# =====================================================================

def test_mandatory_test_1_explicit_delhi_not_ahmedabad():
    """TEST 1: User in Ahmedabad explicitly asks about Delhi. Expected: Delhi data only."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "My profile location is Ahmedabad. What is the current AQI in Delhi?"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["resolved_location"] in ["Delhi", "New Delhi"]
    assert "delhi" in data["context_used"]["location"].lower()
    assert "delhi" in data["reply"].lower()


def test_mandatory_test_2_compare_delhi_and_ahmedabad():
    """TEST 2: 'Compare Delhi and Ahmedabad.' Expected: Data for both cities."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "Compare Delhi and Ahmedabad."},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["resolution_mode"] == "comparison"
    reply = data["reply"].lower()
    assert "delhi" in reply
    assert "ahmedabad" in reply


def test_mandatory_test_3_aqi_in_mumbai():
    """TEST 3: 'What is the AQI in Mumbai?' Expected: Mumbai data, not Delhi or Ahmedabad."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "What is the AQI in Mumbai?"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["resolved_location"] == "Mumbai"
    assert "mumbai" in data["reply"].lower()


def test_mandatory_test_4_which_city_has_better_air_quality():
    """TEST 4: 'Which city has better air quality, Delhi or Mumbai?' Expected: A data-based comparison."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "Which city has better air quality, Delhi or Mumbai?"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["resolution_mode"] == "comparison"
    reply = data["reply"].lower()
    assert "delhi" in reply
    assert "mumbai" in reply


def test_mandatory_test_5_retain_established_city_on_follow_up():
    """TEST 5: Conversational follow-up retains established city (Delhi)."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    t1_resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "What is the AQI in Delhi?"},
    )
    assert t1_resp.status_code == 200
    t1_reply = t1_resp.json()["data"]["reply"]

    history = [
        {"role": "user", "content": "What is the AQI in Delhi?"},
        {"role": "model", "content": t1_reply},
    ]

    t2_resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "What about tomorrow?", "history": history},
    )
    assert t2_resp.status_code == 200
    t2_data = t2_resp.json()["data"]
    assert t2_data["resolved_location"] in ["Delhi", "New Delhi"]
    assert "delhi" in t2_data["context_used"]["location"].lower()


def test_mandatory_test_6_personalized_commute_advice():
    """TEST 6: 'How can I reduce pollution exposure during my daily commute?' Expected: Two-wheeler advice."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "How can I reduce pollution exposure during my daily commute?"},
    )
    assert resp.status_code == 200
    reply = resp.json()["data"]["reply"].lower()
    assert any(w in reply for w in ["two-wheeler", "n95", "respirat", "mask", "commute"])


def test_mandatory_test_7_pm25_vs_pm10_explanation():
    """TEST 7: 'Explain the difference between PM2.5 and PM10.' Expected: Particulate size distinction."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "Explain the difference between PM2.5 and PM10."},
    )
    assert resp.status_code == 200
    reply = resp.json()["data"]["reply"].lower()
    assert "pm2.5" in reply or "2.5" in reply
    assert "pm10" in reply or "10" in reply
    assert any(w in reply for w in ["micrometer", "micron", "diameter", "alveol", "bloodstream", "respiratory", "coarse", "fine"])


def test_mandatory_test_8_open_windows_in_delhi():
    """TEST 8: 'Should I open my windows right now in Delhi?' Expected: Delhi-specific advice."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "Should I open my windows right now in Delhi?"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["resolved_location"] in ["Delhi", "New Delhi"]
    reply = data["reply"].lower()
    assert "delhi" in reply
    assert "window" in reply


def test_mandatory_test_9_unresolvable_city_no_silent_fallback():
    """TEST 9: 'Show me the AQI in AtlantisXyzCity9999' Expected: Unresolved location error, not Ahmedabad."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.post(
        "/api/recommendations/chat",
        headers=headers,
        json={"message": "Show me the AQI in AtlantisXyzCity9999"},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["resolution_mode"] == "unresolved"
    reply = data["reply"].lower()
    assert "atlantisxyzcity9999" in reply or "could not locate" in reply or "not found" in reply


def test_mandatory_test_10_fallback_clearly_identified():
    """TEST 10: Disable Gemini temporarily. Expected: Rule-based fallback identified."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    with patch.object(recommendation_engine.ai_provider, "is_configured", return_value=False):
        resp = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "What is the AQI in Delhi?"},
        )
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["generation_source"] == "rule_based_fallback"
        assert data["resolved_location"] in ["Delhi", "New Delhi"]
        assert "delhi" in data["reply"].lower()


def test_fallback_weather_and_dispersion_query():
    """Verify that weather and dispersion queries are recognized as valid and answered directly in fallback mode."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    with patch.object(recommendation_engine.ai_provider, "is_configured", return_value=False):
        resp = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "What is Delhi weather currently?"},
        )
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["generation_source"] == "rule_based_fallback"
        assert data["resolved_location"] in ["Delhi", "New Delhi"]
        reply = data["reply"]
        # Must answer weather, not reject as unrelated inquiry
        assert "unrelated inquiry" not in reply.lower()
        assert "weather in" in reply.lower() or "temperature" in reply.lower()
        assert "atmospheric dispersion" in reply.lower()


def test_fallback_aqi_formatting_no_duplicate_labels():
    """Verify fallback responses format clean AQI badges without duplicate labels (e.g. no 'US AQI US AQI')."""
    token = create_access_token(subject=1)
    headers = {"Authorization": f"Bearer {token}"}

    with patch.object(recommendation_engine.ai_provider, "is_configured", return_value=False):
        # Query that hits outdoor exercise fallback
        resp = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "Is it safe to go for an outdoor jog in the morning?"},
        )
        assert resp.status_code == 200
        reply = resp.json()["data"]["reply"]
        assert "us aqi us aqi" not in reply.lower()
        assert "us aqi **us aqi" not in reply.lower()

        # Query that hits out of domain fallback
        resp_out = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "Tell me a joke about airplanes."},
        )
        assert resp_out.status_code == 200
        reply_out = resp_out.json()["data"]["reply"]
        assert "us aqi us aqi" not in reply_out.lower()
        assert "us aqi **us aqi" not in reply_out.lower()



