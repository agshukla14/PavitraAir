from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.i18n import verify_language_script
from app.main import app
from app.models.community import ChallengeParticipation, CommunityChallenge
from app.models.user import User, UserProfile
from app.services.community.community_engine import CommunityEngine, anonymize_display_name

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
    """Create test users User A and User B in the isolated test database and seed challenges."""
    app.dependency_overrides[get_db] = override_get_db
    CommunityEngine.reset_daily_accumulator()
    db = TestingSessionLocal()
    db.query(ChallengeParticipation).delete()
    db.query(CommunityChallenge).delete()
    db.query(UserProfile).delete()
    db.query(User).delete()
    db.commit()

    # User A: Aarav Sharma (Delhi)
    user_a = User(
        id=1,
        full_name="Aarav Sharma",
        email="aarav.sharma@example.org",
        password_hash="fakehash_a",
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
    )
    db.add(profile_a)

    # User B: Priya Patel (Mumbai)
    user_b = User(
        id=2,
        full_name="Priya Patel",
        email="priya.patel@example.org",
        password_hash="fakehash_b",
        is_active=True,
    )
    db.add(user_b)
    db.flush()

    profile_b = UserProfile(
        user_id=user_b.id,
        city="Mumbai",
        state="Maharashtra",
        latitude=19.0760,
        longitude=72.8777,
    )
    db.add(profile_b)

    db.commit()

    # Seed default challenges into this isolated test DB
    CommunityEngine.ensure_seeded_challenges(db)
    db.close()


def get_auth_headers(user_id: int) -> dict:
    token = create_access_token(subject=str(user_id))
    return {"Authorization": f"Bearer {token}"}


class TestCommunityChallengesAuth:
    """Test authentication requirements on all community challenge endpoints."""

    def test_unauthenticated_requests_blocked(self):
        resp1 = client.get("/api/community/overview")
        assert resp1.status_code == 401

        resp2 = client.get("/api/community/challenges")
        assert resp2.status_code == 401

        resp3 = client.post("/api/community/challenges/1/join")
        assert resp3.status_code == 401

        resp4 = client.post("/api/community/challenges/1/progress", json={"increment": 1.0})
        assert resp4.status_code == 401

        resp5 = client.delete("/api/community/challenges/1/leave")
        assert resp5.status_code == 401


class TestCommunityChallengesEngineAndEndpoints:
    """Test functionality of community challenges, progress tracking, and collective impact."""

    def test_get_overview_auto_seeds_challenges(self):
        headers = get_auth_headers(1)
        response = client.get("/api/community/overview", headers=headers)
        assert response.status_code == 200
        data = response.json()["data"]

        # Verify collective impact object
        assert "collective_impact" in data
        assert data["collective_impact"]["total_members"] >= 2
        assert data["collective_impact"]["active_enrollments"] == 0
        assert data["collective_impact"]["total_completed_challenges"] == 0
        assert data["collective_impact"]["total_co2_saved_kg"] == 0.0

        # Verify challenges seeded (8 default challenges across 4 categories)
        challenges = data["challenges"]
        assert len(challenges) >= 8
        slugs = [c["slug"] for c in challenges]
        assert "metro_master" in slugs
        assert "wfh_hero" in slugs
        assert "clean_sleep_sanctuary" in slugs
        assert "anti_idling_champion" in slugs
        assert "ev_charging_shift" in slugs

        # Verify all 4 required challenge categories are present
        categories = {c["category"] for c in challenges}
        assert "transport" in categories
        assert "indoor_air" in categories
        assert "household" in categories
        assert "emission_reduction" in categories

        # Subsequent call receives the committed seeded challenges
        response2 = client.get("/api/community/overview", headers=headers)
        assert response2.status_code == 200
        assert len(response2.json()["data"]["challenges"]) == len(challenges)

        # Current user has no participation yet
        for c in challenges:
            assert c["user_participation"] is None

        # Verify start_date and end_date are populated on database entities
        db = TestingSessionLocal()
        db_challenges = db.query(CommunityChallenge).all()
        for ch in db_challenges:
            assert ch.start_date is not None
            assert ch.end_date is not None
            assert ch.end_date > ch.start_date
        db.close()

        # Verify privacy assurance notice
        assert "privacy_assurance" in data
        assert "anonymized" in data["privacy_assurance"].lower()

    def test_join_challenge_and_progress_flow(self):
        headers = get_auth_headers(1)

        # 1. Fetch overview to get challenge ID for 'metro_master'
        overview_resp = client.get("/api/community/overview", headers=headers)
        challenges = overview_resp.json()["data"]["challenges"]
        metro_ch = next(c for c in challenges if c["slug"] == "metro_master")
        ch_id = metro_ch["id"]

        # 2. Join the challenge
        join_resp = client.post(f"/api/community/challenges/{ch_id}/join", headers=headers)
        assert join_resp.status_code == 200
        join_data = join_resp.json()["data"]
        assert join_data["id"] == ch_id
        assert join_data["participant_count"] >= 1
        assert join_data["user_participation"] is not None
        assert join_data["user_participation"]["progress_value"] == 0.0
        assert join_data["user_participation"]["is_completed"] is False

        # 3. Log progress within daily cap (metro_master has cap = 1.0)
        prog_resp1 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 1.0},
        )
        assert prog_resp1.status_code == 200
        prog_data1 = prog_resp1.json()["data"]
        assert prog_data1["new_progress_value"] == 1.0
        assert prog_data1["is_completed"] is False
        assert prog_data1["co2_saved_increment_kg"] == round(1.0 * metro_ch["co2_impact_per_unit_kg"], 2)

        # 4. Create and complete a 1-day challenge with target 1.0 to verify completion flow
        db = TestingSessionLocal()
        quick_ch = CommunityChallenge(
            slug="quick_finish_ch",
            title="Quick Finish",
            description="One-step completion test",
            category="indoor_air",
            target_value=1.0,
            unit="sessions",
            co2_impact_per_unit_kg=2.0,
            duration_days=1,
            difficulty="easy",
            is_active=True,
            start_date=datetime.utcnow() - timedelta(days=1),
            end_date=datetime.utcnow() + timedelta(days=1),
        )
        db.add(quick_ch)
        db.commit()
        db.refresh(quick_ch)
        q_id = quick_ch.id
        db.close()

        prog_resp2 = client.post(
            f"/api/community/challenges/{q_id}/progress",
            headers=headers,
            json={"increment": 1.0},
        )
        assert prog_resp2.status_code == 200
        prog_data2 = prog_resp2.json()["data"]
        assert prog_data2["new_progress_value"] == 1.0
        assert prog_data2["is_completed"] is True

        # 5. Verify overview reflects collective impact and completed challenge
        ov_after = client.get("/api/community/overview", headers=headers)
        impact = ov_after.json()["data"]["collective_impact"]
        assert impact["total_completed_challenges"] == 1
        assert impact["total_co2_saved_kg"] > 0
        assert impact["tree_seedlings_equivalent"] > 0

    def test_leave_challenge_resets_user_participation(self):
        headers = get_auth_headers(1)

        # Seed and get challenge
        ov = client.get("/api/community/overview", headers=headers).json()["data"]
        ch_id = ov["challenges"][0]["id"]

        # Join
        client.post(f"/api/community/challenges/{ch_id}/join", headers=headers)

        # Leave
        leave_resp = client.delete(f"/api/community/challenges/{ch_id}/leave", headers=headers)
        assert leave_resp.status_code == 200
        assert leave_resp.json()["data"] is True

        # Verify challenge is no longer enrolled for user
        ov_after = client.get("/api/community/overview", headers=headers).json()["data"]
        ch_after = next(c for c in ov_after["challenges"] if c["id"] == ch_id)
        assert ch_after["user_participation"] is None

        # Leaving again returns False cleanly
        leave_resp2 = client.delete(f"/api/community/challenges/{ch_id}/leave", headers=headers)
        assert leave_resp2.status_code == 200
        assert leave_resp2.json()["data"] is False

    def test_nonexistent_challenge_returns_404(self):
        headers = get_auth_headers(1)
        resp = client.post("/api/community/challenges/99999/join", headers=headers)
        assert resp.status_code == 404

        resp2 = client.post("/api/community/challenges/99999/progress", headers=headers, json={"increment": 1.0})
        assert resp2.status_code == 404


class TestPrivacyAndLeaderboard:
    """Test leaderboard privacy guarantees and anonymization."""

    def test_anonymize_display_name_helper(self):
        # Full name with two words
        user1 = User(id=10, full_name="John Doe", email="jdoe@secret.com")
        assert anonymize_display_name(user1, 10) == "John D."

        # Single word name
        user2 = User(id=11, full_name="Ayush", email="ayush@secret.com")
        assert anonymize_display_name(user2, 11) == "Ayush M."

        # Three words name
        user3 = User(id=12, full_name="Sita Ram Patel", email="srp@secret.com")
        assert anonymize_display_name(user3, 12) == "Sita P."

        # No full name
        user4 = User(id=13, full_name="", email="blank@secret.com")
        assert anonymize_display_name(user4, 13) == "EcoMember #13"

    def test_leaderboard_contains_no_pii_and_ranks_properly(self):
        headers_a = get_auth_headers(1)
        headers_b = get_auth_headers(2)

        # Get seeded challenges
        ov = client.get("/api/community/overview", headers=headers_a).json()["data"]
        ch1 = ov["challenges"][0]["id"]
        ch2 = ov["challenges"][1]["id"]

        # User A logs 1.0 on ch1 (metro_master: 1.86 kg)
        client.post(f"/api/community/challenges/{ch1}/progress", headers=headers_a, json={"increment": 1.0})

        # User B logs 1.0 on ch1 (1.86 kg) and 1.0 on ch2 (wfh_hero: 4.08 kg) -> total 5.94 kg
        client.post(f"/api/community/challenges/{ch1}/progress", headers=headers_b, json={"increment": 1.0})
        client.post(f"/api/community/challenges/{ch2}/progress", headers=headers_b, json={"increment": 1.0})

        # Check leaderboard from User A's perspective
        resp_a = client.get("/api/community/overview", headers=headers_a)
        leaderboard = resp_a.json()["data"]["leaderboard"]

        assert len(leaderboard) >= 2
        # Verify no email addresses or GPS coordinates exist in leaderboard entries
        for entry in leaderboard:
            assert "@" not in entry["display_name"]
            assert "example.org" not in entry["display_name"]
            assert "delhi" not in entry["display_name"].lower()
            assert "mumbai" not in entry["display_name"].lower()
            assert not hasattr(entry, "email")
            assert not hasattr(entry, "latitude")

        # User B has more progress, should be ranked 1st
        top_rank = leaderboard[0]
        assert top_rank["user_id"] == 2
        assert top_rank["display_name"] == "Priya P."
        assert top_rank["is_current_user"] is False

        # User A is ranked 2nd and is marked as current user
        second_rank = leaderboard[1]
        assert second_rank["user_id"] == 1
        assert second_rank["display_name"] == "Aarav S."
        assert second_rank["is_current_user"] is True


class TestCommunityIntegrity:
    """Test challenge integrity: active status, scheduling window, daily progress cap."""

    def test_inactive_challenge_rejected(self):
        headers = get_auth_headers(1)
        db = TestingSessionLocal()
        ch = db.query(CommunityChallenge).first()
        ch.is_active = False
        ch_id = ch.id
        db.commit()
        db.close()

        resp = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 1.0},
        )
        assert resp.status_code == 400
        assert "Cannot log progress on an inactive challenge." in resp.json()["detail"]

    def test_outside_schedule_window_rejected(self):
        headers = get_auth_headers(1)
        db = TestingSessionLocal()
        # Challenge ended in past
        past_ch = CommunityChallenge(
            slug="past_challenge",
            title="Past Initiative",
            description="Ended in the past",
            category="transport",
            target_value=5.0,
            unit="trips",
            co2_impact_per_unit_kg=1.0,
            duration_days=5,
            difficulty="easy",
            is_active=True,
            start_date=datetime.utcnow() - timedelta(days=20),
            end_date=datetime.utcnow() - timedelta(days=5),
        )
        # Challenge starting in future
        future_ch = CommunityChallenge(
            slug="future_challenge",
            title="Future Initiative",
            description="Starts in the future",
            category="transport",
            target_value=5.0,
            unit="trips",
            co2_impact_per_unit_kg=1.0,
            duration_days=5,
            difficulty="easy",
            is_active=True,
            start_date=datetime.utcnow() + timedelta(days=5),
            end_date=datetime.utcnow() + timedelta(days=20),
        )
        db.add(past_ch)
        db.add(future_ch)
        db.commit()
        db.refresh(past_ch)
        db.refresh(future_ch)
        past_id = past_ch.id
        future_id = future_ch.id
        db.close()

        resp_past = client.post(
            f"/api/community/challenges/{past_id}/progress",
            headers=headers,
            json={"increment": 1.0},
        )
        assert resp_past.status_code == 400
        assert "Cannot log progress outside the challenge active schedule window." in resp_past.json()["detail"]

        resp_future = client.post(
            f"/api/community/challenges/{future_id}/progress",
            headers=headers,
            json={"increment": 1.0},
        )
        assert resp_future.status_code == 400
        assert "Cannot log progress outside the challenge active schedule window." in resp_future.json()["detail"]

    def test_daily_cap_exceeded_rejected_with_409(self):
        headers = get_auth_headers(1)
        db = TestingSessionLocal()
        CommunityEngine.reset_daily_accumulator(db)
        ch = db.query(CommunityChallenge).filter(CommunityChallenge.slug == "metro_master").first()
        ch_id = ch.id
        db.close()

        # metro_master has target 10, duration 30 -> daily_cap = 1
        # Logging 1.0 succeeds
        resp1 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 1.0},
        )
        assert resp1.status_code == 200

        # Logging further progress on the same day exceeds daily cap -> 409 Conflict
        resp2 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 0.5},
        )
        assert resp2.status_code == 409
        assert "Daily logging limit reached (1 trips/day). Please return tomorrow." in resp2.json()["detail"]

    def test_successful_increment_within_cap(self):
        headers = get_auth_headers(1)
        db = TestingSessionLocal()
        ch = CommunityChallenge(
            slug="multi_step_day_challenge",
            title="Multi Step Day",
            description="Allows multiple increments per day within cap",
            category="transport",
            target_value=10.0,
            unit="trips",
            co2_impact_per_unit_kg=1.5,
            duration_days=2,  # ceil(10 / 2) = 5 trips/day
            difficulty="easy",
            is_active=True,
            start_date=datetime.utcnow() - timedelta(days=1),
            end_date=datetime.utcnow() + timedelta(days=2),
        )
        db.add(ch)
        db.commit()
        db.refresh(ch)
        ch_id = ch.id
        db.close()

        # Step 1: Log 2.0 (cumulative 2.0 / 5.0) -> succeeds
        resp1 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 2.0},
        )
        assert resp1.status_code == 200
        assert resp1.json()["data"]["new_progress_value"] == 2.0

        # Step 2: Log 2.0 (cumulative 4.0 / 5.0) -> succeeds
        resp2 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 2.0},
        )
        assert resp2.status_code == 200
        assert resp2.json()["data"]["new_progress_value"] == 4.0

        # Step 3: Log 2.0 (cumulative would be 6.0 > 5.0 cap) -> 409
        resp3 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 2.0},
        )
        assert resp3.status_code == 409
        assert "Daily logging limit reached (5 trips/day). Please return tomorrow." in resp3.json()["detail"]

    def test_log_progress_request_schema_validation(self):
        headers = get_auth_headers(1)
        db = TestingSessionLocal()
        ch = db.query(CommunityChallenge).first()
        ch_id = ch.id
        db.close()

        # increment < 0.1 -> 422
        resp_low = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 0.05},
        )
        assert resp_low.status_code == 422

        # increment > 10.0 -> 422
        resp_high = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 15.0},
        )
        assert resp_high.status_code == 422

    def test_community_overview_i18n_headers(self):
        headers_hi = {**get_auth_headers(1), "Accept-Language": "hi"}
        resp_hi = client.get("/api/community/overview", headers=headers_hi)
        assert resp_hi.status_code == 200
        data_hi = resp_hi.json()["data"]
        assert any(verify_language_script(c["title"], "hi") for c in data_hi["challenges"])

        headers_gu = {**get_auth_headers(1), "Accept-Language": "gu"}
        resp_gu = client.get("/api/community/overview", headers=headers_gu)
        assert resp_gu.status_code == 200
        data_gu = resp_gu.json()["data"]
        assert any(verify_language_script(c["title"], "gu") for c in data_gu["challenges"])
