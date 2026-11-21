import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.core.rate_limiter import ai_rate_limiter
from app.main import app
from app.models.user import User, UserProfile
from app.models.community import CommunityChallenge, ChallengeParticipation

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
    """Create test users and reset rate limiters."""
    ai_rate_limiter.reset()
    app.dependency_overrides[get_db] = override_get_db
    db = TestingSessionLocal()
    db.query(ChallengeParticipation).delete()
    db.query(CommunityChallenge).delete()
    db.query(UserProfile).delete()
    db.query(User).delete()
    db.commit()

    user = User(
        id=1,
        full_name="Security Auditor",
        email="auditor@pavitraair.org",
        password_hash="fakehash",
        is_active=True,
    )
    db.add(user)
    db.flush()

    profile = UserProfile(
        user_id=user.id,
        city="Delhi",
        state="Delhi",
        latitude=28.6139,
        longitude=77.2090,
    )
    db.add(profile)
    db.commit()
    db.close()


def get_auth_headers(user_id: int = 1) -> dict:
    token = create_access_token(subject=str(user_id))
    return {"Authorization": f"Bearer {token}"}


class TestSecurityHeaders:
    """Verify security headers are injected into HTTP responses."""

    def test_security_headers_present_on_endpoints(self):
        resp = client.get("/")
        assert resp.status_code == 200
        headers = resp.headers

        assert headers.get("X-Content-Type-Options") == "nosniff"
        assert headers.get("X-Frame-Options") == "DENY"
        assert headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
        assert "1; mode=block" in headers.get("X-XSS-Protection", "")


class TestInputValidationAndFieldBounds:
    """Verify Pydantic field bounds reject invalid or malicious oversized inputs."""

    def test_chat_message_min_and_max_length(self):
        headers = get_auth_headers(1)

        # Too short (< 2 chars)
        resp_short = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": "a"},
        )
        assert resp_short.status_code == 422

        # Too long (> 1000 chars)
        oversized_msg = "x" * 1001
        resp_long = client.post(
            "/api/recommendations/chat",
            headers=headers,
            json={"message": oversized_msg},
        )
        assert resp_long.status_code == 422

    def test_invalid_coordinates_rejected(self):
        headers = get_auth_headers(1)

        # Latitude out of bounds (> 90.0)
        resp_lat = client.get(
            "/api/recommendations/personalized?latitude=105.0&longitude=77.0",
            headers=headers,
        )
        assert resp_lat.status_code == 422

        # Longitude out of bounds (< -180.0)
        resp_lon = client.get(
            "/api/recommendations/personalized?latitude=28.0&longitude=-195.0",
            headers=headers,
        )
        assert resp_lon.status_code == 422

    def test_simulator_bounds_validation(self):
        headers = get_auth_headers(1)

        # Distance <= 0.1
        resp_dist = client.post(
            "/api/simulator/run",
            headers=headers,
            json={"baseline_mode": "petrol_car", "target_mode": "metro_rail", "one_way_distance_km": 0.05},
        )
        assert resp_dist.status_code == 422

        # Working days > 7
        resp_days = client.post(
            "/api/simulator/run",
            headers=headers,
            json={"baseline_mode": "petrol_car", "target_mode": "metro_rail", "working_days_per_week": 8},
        )
        assert resp_days.status_code == 422


class TestAiRateLimiting:
    """Verify in-memory rate limiting triggers 429 when thresholds are exceeded."""

    def test_rate_limiter_triggers_429_on_burst(self):
        headers = get_auth_headers(1)

        # Exhaust rate limit artificially by setting low requests per minute on ai_rate_limiter
        original_limit = ai_rate_limiter.requests_per_minute
        ai_rate_limiter.requests_per_minute = 3
        try:
            # 3 valid calls
            for _ in range(3):
                resp = client.post(
                    "/api/recommendations/chat",
                    headers=headers,
                    json={"message": "What is the US AQI today?"},
                )
                assert resp.status_code == 200

            # 4th call exceeds threshold and returns 429
            resp_blocked = client.post(
                "/api/recommendations/chat",
                headers=headers,
                json={"message": "What is the US AQI today?"},
            )
            assert resp_blocked.status_code == 429
            assert "Rate limit exceeded" in resp_blocked.json()["detail"]
            assert resp_blocked.headers.get("Retry-After") == "60"
        finally:
            ai_rate_limiter.requests_per_minute = original_limit
            ai_rate_limiter.reset()


class TestPrivacyAndUserIsolation:
    """Verify community endpoints never leak PII and endpoints strictly enforce auth."""

    def test_community_overview_zero_pii_leak(self):
        headers = get_auth_headers(1)
        resp = client.get("/api/community/overview", headers=headers)
        assert resp.status_code == 200
        content = resp.text

        # Verify no email addresses or GPS coordinates exist in response payload
        assert "auditor@pavitraair.org" not in content
        assert "@pavitraair.org" not in content
        assert "28.6139" not in content
        assert "77.209" not in content

    def test_protected_endpoints_require_jwt_auth(self):
        endpoints = [
            ("GET", "/api/users/profile"),
            ("GET", "/api/recommendations/personalized"),
            ("GET", "/api/recommendations/history"),
            ("POST", "/api/recommendations/chat"),
            ("GET", "/api/planner/today"),
            ("POST", "/api/planner/generate"),
            ("GET", "/api/indoor/guidance"),
            ("POST", "/api/indoor/refresh"),
            ("GET", "/api/impact/summary"),
            ("GET", "/api/simulator/defaults"),
            ("POST", "/api/simulator/run"),
            ("GET", "/api/community/overview"),
        ]

        for method, path in endpoints:
            if method == "GET":
                r = client.get(path)
            else:
                r = client.post(path, json={})
            assert r.status_code == 401, f"Expected 401 for unauthenticated {method} {path}, got {r.status_code}"
