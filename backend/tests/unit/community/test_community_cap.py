"""
Tests for database-backed community challenge daily logging cap.
Verifies that:
1. Daily progress is tracked in `challenge_progress_logs` table.
2. Daily cap enforcement survives restarts / session reloads.
3. Concurrent logging requests correctly enforce the daily limit.
"""

from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base
from app.models.community import ChallengeParticipation, ChallengeProgressLog, CommunityChallenge
from app.models.user import User
from app.services.community.community_engine import CommunityEngine

engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


class TestCommunityDailyCap:
    """Test suite for persistent, multi-worker community challenge daily caps."""

    @pytest.fixture
    def test_user_and_challenge(self):
        user_id = None
        challenge_id = None
        with SessionLocal() as db:
            user = User(
                email=f"cap_user_{datetime.now(UTC).timestamp()}@pavitraair.org",
                full_name="Cap Test User",
                password_hash="fakehash",
                is_active=True,
            )
            db.add(user)
            db.flush()
            user_id = user.id

            challenge = CommunityChallenge(
                slug=f"test_cap_challenge_{datetime.now(UTC).timestamp()}",
                title="Cap Test Challenge",
                description="Testing daily cap enforcement",
                category="transport",
                target_value=10.0,
                unit="trips",
                co2_impact_per_unit_kg=1.5,
                duration_days=10,
                difficulty="easy",
                is_active=True,
                start_date=datetime.now(UTC),
                end_date=datetime.now(UTC) + timedelta(days=10),
            )
            db.add(challenge)
            db.commit()
            challenge_id = challenge.id

        with SessionLocal() as db:
            u = db.query(User).filter(User.id == user_id).first()
            c = db.query(CommunityChallenge).filter(CommunityChallenge.id == challenge_id).first()
            yield u, c

        with SessionLocal() as db:
            db.query(ChallengeProgressLog).filter(ChallengeProgressLog.user_id == user_id).delete()
            db.query(ChallengeParticipation).filter(ChallengeParticipation.user_id == user_id).delete()
            db.query(CommunityChallenge).filter(CommunityChallenge.id == challenge_id).delete()
            db.query(User).filter(User.id == user_id).delete()
            db.commit()

    def test_daily_cap_enforcement_and_db_persistence(self, test_user_and_challenge):
        user, challenge = test_user_and_challenge

        # First session: log 1.0 unit (matches daily_cap = 1.0)
        with SessionLocal() as db1:
            res1 = CommunityEngine.log_progress(user, challenge.id, increment=1.0, db=db1)
            assert res1.new_progress_value == 1.0

            # Verify recorded in DB log table
            logs = (
                db1.query(ChallengeProgressLog)
                .filter(
                    ChallengeProgressLog.user_id == user.id,
                    ChallengeProgressLog.challenge_id == challenge.id,
                )
                .all()
            )
            assert len(logs) == 1
            assert logs[0].increment == 1.0

        # Second session (simulating server restart / separate worker):
        # Attempting to log another 1.0 unit must raise 409 Conflict
        with SessionLocal() as db2:
            with pytest.raises(HTTPException) as exc_info:
                CommunityEngine.log_progress(user, challenge.id, increment=1.0, db=db2)
            assert exc_info.value.status_code == 409
            assert "Daily logging limit reached" in exc_info.value.detail

    def test_concurrent_logging_requests(self, test_user_and_challenge):
        user, challenge = test_user_and_challenge

        # Pre-enroll user so participation record exists
        with SessionLocal() as db:
            CommunityEngine.join_challenge(user, challenge.id, db=db)

        # Target value = 10, duration = 10 => daily_cap = 1 unit
        # Multiple requests attempt to log increments concurrently
        results = []
        errors = []

        def worker_log():
            with SessionLocal() as db:
                try:
                    res = CommunityEngine.log_progress(user, challenge.id, increment=1.0, db=db)
                    results.append(res.new_progress_value)
                except HTTPException as e:
                    errors.append(e.status_code)

        with ThreadPoolExecutor(max_workers=3) as executor:
            futures = [executor.submit(worker_log) for _ in range(3)]
            for f in futures:
                f.result()

        # Exactly 1 log can succeed within the 1-unit daily cap, remaining 2 must be rejected with 409
        assert len(results) == 1
        assert len(errors) == 2
        assert all(code == 409 for code in errors)
