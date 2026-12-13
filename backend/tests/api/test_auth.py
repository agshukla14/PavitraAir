from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app

# Create isolated in-memory test database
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


# -------------------------------------------------------------
# 1. User Registration Tests
# -------------------------------------------------------------


def test_successful_registration():
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Aarav Sharma",
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert "access_token" in data["data"]
    assert data["data"]["token_type"] == "bearer"
    assert data["data"]["user"]["email"] == "aarav.sharma@example.com"
    assert data["data"]["user"]["full_name"] == "Aarav Sharma"
    # Ensure password hash is never exposed in API response
    assert "password_hash" not in str(data)
    assert "SecurePassword123!" not in str(data)


def test_duplicate_email_registration():
    # Attempt registering with the same email
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Aarav Clone",
            "email": "AARAV.SHARMA@example.com",  # Case insensitivity test
            "password": "AnotherPassword456!",
        },
    )
    assert response.status_code == 400
    assert "already exists" in response.json()["detail"].lower()


def test_invalid_email_registration():
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Invalid Email User",
            "email": "not-an-email",
            "password": "Password123!",
        },
    )
    assert response.status_code == 422


def test_weak_password_registration():
    # Less than 8 characters
    resp1 = client.post(
        "/api/auth/register",
        json={
            "full_name": "Short Password",
            "email": "short@example.com",
            "password": "Pass1",
        },
    )
    assert resp1.status_code == 422

    # No digits
    resp2 = client.post(
        "/api/auth/register",
        json={
            "full_name": "No Digits",
            "email": "nodigits@example.com",
            "password": "PasswordOnly",
        },
    )
    assert resp2.status_code == 422

    # No letters
    resp3 = client.post(
        "/api/auth/register",
        json={
            "full_name": "No Letters",
            "email": "noletters@example.com",
            "password": "1234567890",
        },
    )
    assert resp3.status_code == 422


# -------------------------------------------------------------
# 2. Authentication & Login Tests
# -------------------------------------------------------------


def test_successful_login():
    response = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "access_token" in data["data"]
    assert data["data"]["user"]["email"] == "aarav.sharma@example.com"


def test_incorrect_password_login():
    response = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "WrongPassword999!",
        },
    )
    assert response.status_code == 401
    assert "invalid email or password" in response.json()["detail"].lower()


def test_nonexistent_user_login():
    response = client.post(
        "/api/auth/login",
        json={
            "email": "nonexistent@example.com",
            "password": "SomePassword123!",
        },
    )
    assert response.status_code == 401


def test_protected_endpoint_without_token():
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_expired_or_invalid_token():
    # Pass malformed token
    resp_invalid = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer totally-invalid-token"},
    )
    assert resp_invalid.status_code == 401

    # Pass expired token
    expired_token = create_access_token(
        subject=1,
        expires_delta=timedelta(seconds=-10),
    )
    resp_expired = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert resp_expired.status_code == 401


def test_get_current_user_me():
    # Login to get valid token
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    token = login_resp.json()["data"]["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["email"] == "aarav.sharma@example.com"
    assert data["full_name"] == "Aarav Sharma"
    assert data["profile"] is not None
    assert data["profile"]["onboarding_completed"] is False


def test_logout_endpoint():
    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert response.json()["success"] is True


# -------------------------------------------------------------
# 3. User Profile & Multi-Step Onboarding Tests
# -------------------------------------------------------------


def test_profile_update():
    # Login user
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    token = login_resp.json()["data"]["access_token"]
    auth_header = {"Authorization": f"Bearer {token}"}

    # Update profile
    update_resp = client.put(
        "/api/users/profile",
        headers=auth_header,
        json={
            "full_name": "Aarav K. Sharma",
            "age_group": "18–35",
            "city": "Ahmedabad",
            "state": "Gujarat",
            "country": "India",
            "latitude": 23.0225,
            "longitude": 72.5714,
            "household_size": 4,
        },
    )
    assert update_resp.status_code == 200
    user_data = update_resp.json()["data"]
    assert user_data["full_name"] == "Aarav K. Sharma"
    assert user_data["profile"]["city"] == "Ahmedabad"
    assert user_data["profile"]["household_size"] == 4


def test_onboarding_household_consistency_validation():
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    token = login_resp.json()["data"]["access_token"]
    auth_header = {"Authorization": f"Bearer {token}"}

    # Inconsistent payload: household_size=4, but members sum to 3
    inconsistent_payload = {
        "basic_info": {
            "full_name": "Aarav Sharma",
            "age_group": "18–35",
            "city": "Ahmedabad",
            "state": "Gujarat",
            "country": "India",
            "latitude": 23.0225,
            "longitude": 72.5714,
            "household_size": 4,
        },
        "household": {
            "children_count": 1,
            "teenagers_count": 0,
            "adults_count": 2,
            "elderly_count": 0,  # 1 + 0 + 2 + 0 = 3 != 4
        },
        "lifestyle": {
            "occupation": "Working professional",
            "transportation_method": "Car",
            "commute_distance": "10–20 km",
            "outdoor_time": "1–2 hours",
            "exercise_frequency": "3-5 days/week",
            "commute_time": "Morning rush (7-10 AM)",
        },
        "environmental": {
            "work_environment": "Indoor",
            "has_air_purifier": True,
            "sustainability_interests": ["EV adoption", "Public transit", "Indoor air filtration"],
            "environmental_concerns": ["Winter smog", "Children respiratory health"],
        },
    }

    resp = client.post("/api/users/onboarding", headers=auth_header, json=inconsistent_payload)
    assert resp.status_code == 422
    assert "does not match the sum of member counts" in str(resp.json())


def test_successful_onboarding_submission():
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    token = login_resp.json()["data"]["access_token"]
    auth_header = {"Authorization": f"Bearer {token}"}

    # Consistent payload: household_size=4, members sum to 4
    valid_payload = {
        "basic_info": {
            "full_name": "Aarav Sharma",
            "age_group": "18–35",
            "city": "Ahmedabad",
            "state": "Gujarat",
            "country": "India",
            "latitude": 23.0225,
            "longitude": 72.5714,
            "household_size": 4,
        },
        "household": {
            "children_count": 1,
            "teenagers_count": 0,
            "adults_count": 2,
            "elderly_count": 1,  # 1 + 0 + 2 + 1 = 4 == 4
        },
        "lifestyle": {
            "occupation": "Working professional",
            "transportation_method": "Car",
            "commute_distance": "10–20 km",
            "outdoor_time": "1–2 hours",
            "exercise_frequency": "3-5 days/week",
            "commute_time": "Morning rush (7-10 AM)",
        },
        "environmental": {
            "work_environment": "Indoor",
            "has_air_purifier": True,
            "sustainability_interests": ["EV adoption", "Indoor air filtration"],
            "environmental_concerns": ["Winter smog", "Children respiratory health"],
        },
    }

    resp = client.post("/api/users/onboarding", headers=auth_header, json=valid_payload)
    assert resp.status_code == 200
    user_data = resp.json()["data"]
    assert user_data["profile"]["onboarding_completed"] is True
    assert user_data["profile"]["city"] == "Ahmedabad"
    assert user_data["household"]["total_count"] == 4
    assert user_data["household"]["elderly_count"] == 1
    assert user_data["lifestyle"]["has_air_purifier"] is True
    assert "EV adoption" in user_data["lifestyle"]["sustainability_interests"]

    # Verify via /api/users/onboarding GET endpoint
    status_resp = client.get("/api/users/onboarding", headers=auth_header)
    assert status_resp.status_code == 200
    assert status_resp.json()["data"]["onboarding_completed"] is True


def test_household_and_preferences_endpoints():
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    token = login_resp.json()["data"]["access_token"]
    auth_header = {"Authorization": f"Bearer {token}"}

    # Update household
    hh_resp = client.put(
        "/api/users/household",
        headers=auth_header,
        json={
            "children_count": 2,
            "teenagers_count": 1,
            "adults_count": 2,
            "elderly_count": 0,
        },
    )
    assert hh_resp.status_code == 200
    assert hh_resp.json()["data"]["total_count"] == 5

    # Update preferences
    pref_resp = client.put(
        "/api/users/preferences",
        headers=auth_header,
        json={
            "occupation": "Work from home",
            "transportation_method": "Walking",
            "commute_distance": "Below 5 km",
            "has_air_purifier": True,
            "sustainability_interests": ["Urban greening"],
            "environmental_concerns": ["Dust and particulate matter"],
        },
    )
    assert pref_resp.status_code == 200
    assert pref_resp.json()["data"]["occupation"] == "Work from home"
    assert pref_resp.json()["data"]["transportation_method"] == "Walking"


# -------------------------------------------------------------
# 4. User Data Isolation Security Test
# -------------------------------------------------------------


def test_user_data_isolation():
    """
    Ensure User B cannot access or modify User A's data.
    All user-specific endpoints derive identity strictly from the JWT token.
    """
    # 1. Register User B
    resp_b = client.post(
        "/api/auth/register",
        json={
            "full_name": "Priya Patel",
            "email": "priya.patel@example.com",
            "password": "PriyaPassword456!",
        },
    )
    assert resp_b.status_code == 201
    token_b = resp_b.json()["data"]["access_token"]
    header_b = {"Authorization": f"Bearer {token_b}"}

    # 2. User B fetches profile -> should get Priya, NOT Aarav
    me_resp_b = client.get("/api/auth/me", headers=header_b)
    assert me_resp_b.status_code == 200
    assert me_resp_b.json()["data"]["email"] == "priya.patel@example.com"
    assert me_resp_b.json()["data"]["full_name"] == "Priya Patel"
    assert me_resp_b.json()["data"]["profile"]["onboarding_completed"] is False

    # 3. User B updates preferences -> does not affect User A
    client.put(
        "/api/users/preferences",
        headers=header_b,
        json={
            "occupation": "Student",
            "transportation_method": "Cycling",
        },
    )

    # 4. Check User A's preferences -> still "Work from home"
    login_a = client.post(
        "/api/auth/login",
        json={
            "email": "aarav.sharma@example.com",
            "password": "SecurePassword123!",
        },
    )
    token_a = login_a.json()["data"]["access_token"]
    header_a = {"Authorization": f"Bearer {token_a}"}

    pref_a = client.get("/api/users/preferences", headers=header_a)
    assert pref_a.status_code == 200
    assert pref_a.json()["data"]["occupation"] == "Work from home"
    assert pref_a.json()["data"]["transportation_method"] == "Walking"


# -------------------------------------------------------------
# 5. Malformed Hash & 429 Response Formatting Tests
# -------------------------------------------------------------


def test_login_malformed_password_hash():
    """Verify that a user with a malformed password hash returns 401, not 500."""
    from app.models.user import User

    db = TestingSessionLocal()
    user = User(
        email="malformed_hash@example.com",
        full_name="Malformed User",
        password_hash="invalid_bcrypt_hash_structure_123",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.close()

    resp = client.post(
        "/api/auth/login",
        json={"email": "malformed_hash@example.com", "password": "AnyPassword123!"},
    )
    assert resp.status_code == 401
    assert "Invalid email or password." in resp.json()["detail"]


def test_login_rate_limiting_429_format():
    """Verify 429 response structure includes Retry-After header, success=False, and readable message."""
    from app.core.rate_limiter import auth_rate_limiter

    auth_rate_limiter.reset()

    responses = []
    for _ in range(12):
        r = client.post(
            "/api/auth/login",
            json={"email": "flood@example.com", "password": "Password123!"},
        )
        responses.append(r)

    last_resp = responses[-1]
    assert last_resp.status_code == 429
    assert "Retry-After" in last_resp.headers
    data = last_resp.json()
    assert data.get("success") is False
    assert "message" in data
