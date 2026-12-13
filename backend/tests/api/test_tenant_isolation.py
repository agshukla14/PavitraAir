import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token, create_refresh_token
from app.main import app
from app.models.action_plan import DailyActionItem, DailyActionPlan
from app.models.impact import SustainabilityActionLog
from app.models.indoor import IndoorActionItem, IndoorGuidancePlan
from app.models.user import User, UserProfile

# Isolated in-memory database for tenant isolation suite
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
def setup_db_override():
    app.dependency_overrides[get_db] = override_get_db
    yield


@pytest.fixture
def users_fixture():
    """Creates two distinct active users in the isolated test database."""
    db = TestingSessionLocal()
    try:
        db.query(DailyActionItem).delete()
        db.query(DailyActionPlan).delete()
        db.query(IndoorActionItem).delete()
        db.query(IndoorGuidancePlan).delete()
        db.query(SustainabilityActionLog).delete()
        db.query(UserProfile).delete()
        db.query(User).delete()
        db.commit()

        user_a = User(
            id=101,
            email="user_a@test.com",
            full_name="User Alpha",
            password_hash="fakehash_a",
            is_active=True,
        )
        db.add(user_a)
        db.flush()
        profile_a = UserProfile(user_id=user_a.id, city="Delhi", onboarding_completed=True)
        db.add(profile_a)

        user_b = User(
            id=102,
            email="user_b@test.com",
            full_name="User Beta",
            password_hash="fakehash_b",
            is_active=True,
        )
        db.add(user_b)
        db.flush()
        profile_b = UserProfile(user_id=user_b.id, city="Mumbai", onboarding_completed=True)
        db.add(profile_b)

        db.commit()
        db.refresh(user_a)
        db.refresh(user_b)

        token_a = create_access_token(user_a.id)
        token_b = create_access_token(user_b.id)

        return {
            "user_a": user_a,
            "user_b": user_b,
            "token_a": token_a,
            "token_b": token_b,
        }
    finally:
        db.close()


def test_user_isolation_me_endpoint(users_fixture):
    """Verifies that /auth/me strictly returns the identity of the bearer token owner."""
    # Request as User A
    resp_a = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {users_fixture['token_a']}"},
    )
    assert resp_a.status_code == 200
    assert resp_a.json()["data"]["email"] == "user_a@test.com"
    assert resp_a.json()["data"]["full_name"] == "User Alpha"

    # Request as User B
    resp_b = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {users_fixture['token_b']}"},
    )
    assert resp_b.status_code == 200
    assert resp_b.json()["data"]["email"] == "user_b@test.com"
    assert resp_b.json()["data"]["full_name"] == "User Beta"


def test_user_isolation_daily_planner(users_fixture):
    """Verifies User B cannot toggle or access User A's action items."""
    db = TestingSessionLocal()
    try:
        user_a = users_fixture["user_a"]
        plan_a = DailyActionPlan(
            user_id=user_a.id,
            plan_date="2026-11-22",
            location_name="Delhi",
            generation_source="rule_based_fallback",
        )
        db.add(plan_a)
        db.flush()
        item_a = DailyActionItem(
            plan_id=plan_a.id,
            time_slot="morning",
            title="Wear N95 Mask",
            description="PM2.5 protection during commute",
            category="commute",
            priority="high",
            is_completed=False,
        )
        db.add(item_a)
        db.commit()
        db.refresh(item_a)
        item_id = item_a.id
    finally:
        db.close()

    # User B tries to toggle User A's item -> Must return 404
    resp = client.patch(
        f"/api/planner/items/{item_id}",
        json={"is_completed": True},
        headers={"Authorization": f"Bearer {users_fixture['token_b']}"},
    )
    assert resp.status_code in (404, 403), f"Expected 404/403 but got {resp.status_code}"

    # Verify User A CAN toggle their own item
    resp_ok = client.patch(
        f"/api/planner/items/{item_id}",
        json={"is_completed": True},
        headers={"Authorization": f"Bearer {users_fixture['token_a']}"},
    )
    assert resp_ok.status_code == 200
    assert resp_ok.json()["data"]["items"][0]["is_completed"] is True


def test_user_isolation_indoor_guidance(users_fixture):
    """Verifies User B cannot toggle User A's indoor action checklist items."""
    db = TestingSessionLocal()
    try:
        user_a = users_fixture["user_a"]
        indoor_plan = IndoorGuidancePlan(
            user_id=user_a.id,
            plan_date="2026-11-22",
            location_name="Delhi",
            ventilation_status="Keep Sealed",
            generation_source="rule_based_fallback",
            safety_disclosure="Modeled estimates only.",
        )
        db.add(indoor_plan)
        db.flush()
        indoor_item = IndoorActionItem(
            plan_id=indoor_plan.id,
            zone="living_area",
            title="Run HEPA Purifier",
            description="Continuous filtration on high mode",
            priority="high",
            is_completed=False,
        )
        db.add(indoor_item)
        db.commit()
        db.refresh(indoor_item)
        indoor_item_id = indoor_item.id
    finally:
        db.close()

    # User B tries to toggle User A's indoor item
    resp_unauthorized = client.patch(
        f"/api/indoor/items/{indoor_item_id}",
        json={"is_completed": True},
        headers={"Authorization": f"Bearer {users_fixture['token_b']}"},
    )
    assert resp_unauthorized.status_code in (404, 403)

    # User A toggles their own item
    resp_ok = client.patch(
        f"/api/indoor/items/{indoor_item_id}",
        json={"is_completed": True},
        headers={"Authorization": f"Bearer {users_fixture['token_a']}"},
    )
    assert resp_ok.status_code == 200
    assert resp_ok.json()["data"]["items"][0]["is_completed"] is True


def test_user_isolation_sustainability_impact(users_fixture):
    """Verifies User B cannot delete or view User A's impact records."""
    db = TestingSessionLocal()
    try:
        user_a = users_fixture["user_a"]
        log = SustainabilityActionLog(
            user_id=user_a.id,
            action_type="commute_switch",
            title="Metro commute instead of cab",
            baseline_mode="petrol_car",
            switched_mode="metro_rail",
            distance_km=18.0,
            co2_saved_kg=2.7,
        )
        db.add(log)
        db.commit()
        db.refresh(log)
        log_id = log.id
    finally:
        db.close()

    # User B tries to delete User A's impact record
    resp = client.delete(
        f"/api/impact/log/{log_id}",
        headers={"Authorization": f"Bearer {users_fixture['token_b']}"},
    )
    assert resp.status_code in (404, 403)

    # User A can delete their own impact record
    resp_ok = client.delete(
        f"/api/impact/log/{log_id}",
        headers={"Authorization": f"Bearer {users_fixture['token_a']}"},
    )
    assert resp_ok.status_code == 200


def test_token_revocation_on_logout(users_fixture):
    """Verifies that calling /auth/logout immediately revokes the access token."""
    token = users_fixture["token_a"]

    # Verify token works before logout
    resp_before = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp_before.status_code == 200

    # Perform logout
    resp_logout = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp_logout.status_code == 200
    assert resp_logout.json()["data"]["revoked"] is True

    # Attempt to reuse the same token -> Must return 401
    resp_after = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp_after.status_code == 401
    assert "revoked" in resp_after.json()["detail"].lower()


def test_refresh_token_rotation(users_fixture):
    """Verifies refresh token rotation: old refresh token is revoked upon rotation."""
    user_id = users_fixture["user_a"].id
    refresh_token = create_refresh_token(subject=user_id)

    # Rotate token once
    resp1 = client.post(
        "/api/auth/refresh",
        json={"refresh_token": refresh_token},
    )
    assert resp1.status_code == 200
    data1 = resp1.json()["data"]
    new_access_token = data1["access_token"]
    new_refresh_token = data1["refresh_token"]
    assert new_access_token is not None
    assert new_refresh_token != refresh_token

    # Reusing the old refresh token must be rejected with 401 (already revoked)
    resp_reuse = client.post(
        "/api/auth/refresh",
        json={"refresh_token": refresh_token},
    )
    assert resp_reuse.status_code == 401

    # Using the fresh access token works
    resp_me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {new_access_token}"},
    )
    assert resp_me.status_code == 200


def test_security_headers_present():
    """Verifies required security headers are attached to responses."""
    resp = client.get("/api/health")
    assert resp.status_code == 200

    headers = resp.headers
    assert headers.get("X-Content-Type-Options") == "nosniff"
    assert headers.get("X-Frame-Options") == "DENY"
    assert headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "Content-Security-Policy" in headers
    assert "Permissions-Policy" in headers
    assert headers.get("Cross-Origin-Opener-Policy") == "same-origin"


def test_body_size_limit_rejection():
    """Verifies that requests exceeding 1MB are rejected with 413 Payload Too Large."""
    headers = {"Content-Length": "2000000"}  # ~2MB
    resp = client.post(
        "/api/auth/login",
        headers=headers,
        content=b"x" * 100,
    )
    assert resp.status_code == 413


def test_cookie_auth_csrf_protection(users_fixture):
    """Verifies cookie-authenticated mutating requests require CSRF header."""
    token = create_access_token(users_fixture["user_a"].id)

    # Set cookie without CSRF header on mutating PUT -> 403 Forbidden
    client.cookies.set("pavitraair_access", token)
    resp_csrf_fail = client.put(
        "/api/users/profile",
        json={"city": "Chandigarh"},
    )
    assert resp_csrf_fail.status_code == 403
    assert "csrf" in resp_csrf_fail.json()["detail"].lower()

    # With X-Requested-With header -> 200 OK
    resp_csrf_ok = client.put(
        "/api/users/profile",
        headers={"X-Requested-With": "XMLHttpRequest"},
        json={"city": "Chandigarh"},
    )
    assert resp_csrf_ok.status_code == 200
    client.cookies.clear()
