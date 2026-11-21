import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app
from app.models.user import User, UserProfile
from app.models.community import CommunityChallenge, ChallengeParticipation
from app.services.community_engine import CommunityEngine, anonymize_display_name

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
    """Create test users User A and User B in the isolated test database."""
    app.dependency_overrides[get_db] = override_get_db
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

        # 3. Log incremental progress (+3 trips)
        prog_resp1 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 3.0},
        )
        assert prog_resp1.status_code == 200
        prog_data1 = prog_resp1.json()["data"]
        assert prog_data1["new_progress_value"] == 3.0
        assert prog_data1["is_completed"] is False
        assert prog_data1["co2_saved_increment_kg"] == round(3.0 * metro_ch["co2_impact_per_unit_kg"], 2)

        # 4. Log remaining trips to trigger completion (target is 10 trips)
        prog_resp2 = client.post(
            f"/api/community/challenges/{ch_id}/progress",
            headers=headers,
            json={"increment": 7.0},
        )
        assert prog_resp2.status_code == 200
        prog_data2 = prog_resp2.json()["data"]
        assert prog_data2["new_progress_value"] == 10.0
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

        # User A logs 5 progress on ch1
        client.post(f"/api/community/challenges/{ch1}/progress", headers=headers_a, json={"increment": 5.0})

        # User B logs 10 progress on ch1 and completes it
        client.post(f"/api/community/challenges/{ch1}/progress", headers=headers_b, json={"increment": 10.0})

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
