import logging
import math
import threading
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.community import ChallengeParticipation, ChallengeProgressLog, CommunityChallenge
from app.models.user import User
from app.schemas.community import (
    CommunityChallengeItem,
    CommunityOverviewResponse,
    LogProgressResponse,
)

from .community_defaults import (
    PRIVACY_ASSURANCE_TEXT,
    anonymize_display_name,
    ensure_seeded_challenges_impl,
    reset_daily_accumulator_impl,
)
from .community_stats import (
    build_challenge_item,
    compute_collective_impact,
    compute_leaderboard,
)

logger = logging.getLogger("pavitraair.community")

__all__ = ["CommunityEngine", "anonymize_display_name"]

_seed_lock = threading.Lock()
_log_lock = threading.Lock()


class CommunityEngine:
    """
    Orchestrates community challenges, user enrollments, progress tracking,
    aggregated impact calculations, and privacy-safe leaderboards.
    """

    @classmethod
    def ensure_seeded_challenges(cls, db: Session) -> None:
        """Seeds default challenges if missing from DB. Protected by threading lock."""
        with _seed_lock:
            ensure_seeded_challenges_impl(db)

    @classmethod
    def reset_daily_accumulator(cls, db: Session | None = None) -> None:
        """Resets the daily progress log table (useful for test isolation)."""
        reset_daily_accumulator_impl(db)

    @classmethod
    def get_community_overview(cls, user: User, db: Session, lang: str = "en") -> CommunityOverviewResponse:
        """
        Computes collective community stats, annotates challenges with user's join status,
        and constructs a privacy-safe leaderboard.
        """
        from app.i18n import translate

        challenges = db.query(CommunityChallenge).filter(CommunityChallenge.is_active.is_(True)).all()

        user_parts = {
            p.challenge_id: p
            for p in db.query(ChallengeParticipation).filter(ChallengeParticipation.user_id == user.id).all()
        }

        participant_counts = dict(
            db.query(
                ChallengeParticipation.challenge_id,
                func.count(ChallengeParticipation.id),
            )
            .group_by(ChallengeParticipation.challenge_id)
            .all()
        )

        challenge_items: list[CommunityChallengeItem] = []
        for ch in challenges:
            item = build_challenge_item(ch, user_parts.get(ch.id), participant_counts.get(ch.id, 0))
            if lang in {"hi", "gu"}:
                t_title = translate(f"community.challenges.{ch.slug}.title", lang)
                if t_title != f"community.challenges.{ch.slug}.title":
                    item.title = t_title
                t_desc = translate(f"community.challenges.{ch.slug}.description", lang)
                if t_desc != f"community.challenges.{ch.slug}.description":
                    item.description = t_desc
            challenge_items.append(item)

        all_participations = (
            db.query(ChallengeParticipation, CommunityChallenge)
            .join(CommunityChallenge, ChallengeParticipation.challenge_id == CommunityChallenge.id)
            .all()
        )

        collective_impact = compute_collective_impact(db, all_participations)
        top_leaderboard, current_user_rank = compute_leaderboard(db, all_participations, user)

        privacy_text = PRIVACY_ASSURANCE_TEXT
        if lang in {"hi", "gu"}:
            t_priv = translate("community.privacy_assurance", lang)
            if t_priv != "community.privacy_assurance":
                privacy_text = t_priv

        return CommunityOverviewResponse(
            collective_impact=collective_impact,
            challenges=challenge_items,
            leaderboard=top_leaderboard,
            current_user_rank=current_user_rank,
            privacy_assurance=privacy_text,
        )

    @classmethod
    def join_challenge(cls, user: User, challenge_id: int, db: Session) -> CommunityChallengeItem:
        """Enrolls user in the requested challenge. Idempotent if already joined."""
        challenge = db.query(CommunityChallenge).filter(CommunityChallenge.id == challenge_id).first()
        if not challenge:
            raise ValueError(f"Challenge with ID {challenge_id} not found.")

        existing_part = (
            db.query(ChallengeParticipation)
            .filter(
                ChallengeParticipation.user_id == user.id,
                ChallengeParticipation.challenge_id == challenge_id,
            )
            .first()
        )

        if not existing_part:
            existing_part = ChallengeParticipation(
                user_id=user.id,
                challenge_id=challenge_id,
                progress_value=0.0,
                is_completed=False,
                joined_at=datetime.now(UTC),
            )
            db.add(existing_part)
            db.commit()
            db.refresh(existing_part)

        part_count = (
            db.query(func.count(ChallengeParticipation.id))
            .filter(ChallengeParticipation.challenge_id == challenge_id)
            .scalar()
            or 1
        )

        return build_challenge_item(challenge, existing_part, part_count)

    @classmethod
    def log_progress(
        cls,
        user: User,
        challenge_id: int,
        increment: float,
        db: Session,
    ) -> LogProgressResponse:
        """
        Increments user's progress on an enrolled challenge, updating completion state.
        Enforces challenge active status, scheduling window, and daily logging cap.
        """
        challenge = db.query(CommunityChallenge).filter(CommunityChallenge.id == challenge_id).first()
        if not challenge:
            raise ValueError(f"Challenge with ID {challenge_id} not found.")

        if not challenge.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot log progress on an inactive challenge.",
            )

        now = datetime.now(UTC)
        now_naive = now.replace(tzinfo=None)
        start_dt = challenge.start_date.replace(tzinfo=None) if challenge.start_date else None
        end_dt = challenge.end_date.replace(tzinfo=None) if challenge.end_date else None

        if (start_dt and now_naive < start_dt) or (end_dt and now_naive > end_dt):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot log progress outside the challenge active schedule window.",
            )

        duration = max(1, challenge.duration_days)
        daily_cap = max(1, math.ceil(challenge.target_value / duration))

        with _log_lock:
            today_start = now_naive.replace(hour=0, minute=0, second=0, microsecond=0)
            today_end = today_start + timedelta(days=1)
            logged_today_raw = (
                db.query(func.coalesce(func.sum(ChallengeProgressLog.increment), 0.0))
                .filter(
                    ChallengeProgressLog.user_id == user.id,
                    ChallengeProgressLog.challenge_id == challenge_id,
                    ChallengeProgressLog.logged_at >= today_start,
                    ChallengeProgressLog.logged_at < today_end,
                )
                .scalar()
            )
            logged_today = float(logged_today_raw or 0.0)

            if round(logged_today + increment, 4) > daily_cap:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Daily logging limit reached ({daily_cap} {challenge.unit}/day). Please return tomorrow.",
                )

            participation = (
                db.query(ChallengeParticipation)
                .filter(
                    ChallengeParticipation.user_id == user.id,
                    ChallengeParticipation.challenge_id == challenge_id,
                )
                .first()
            )

            if not participation:
                try:
                    participation = ChallengeParticipation(
                        user_id=user.id,
                        challenge_id=challenge_id,
                        progress_value=0.0,
                        is_completed=False,
                        joined_at=datetime.now(UTC),
                    )
                    db.add(participation)
                    db.flush()
                except Exception:
                    db.rollback()
                    participation = (
                        db.query(ChallengeParticipation)
                        .filter(
                            ChallengeParticipation.user_id == user.id,
                            ChallengeParticipation.challenge_id == challenge_id,
                        )
                        .first()
                    )
                    if not participation:
                        raise

            old_progress = participation.progress_value
            new_progress = min(challenge.target_value, round(old_progress + increment, 2))
            participation.progress_value = new_progress

            is_now_completed = bool(new_progress >= challenge.target_value)
            if is_now_completed and not participation.is_completed:
                participation.is_completed = True
                participation.completed_at = datetime.now(UTC)

            participation.updated_at = datetime.now(UTC)

            progress_log = ChallengeProgressLog(
                user_id=user.id,
                challenge_id=challenge_id,
                participation_id=participation.id,
                increment=increment,
                logged_at=now_naive,
            )
            db.add(progress_log)
            db.commit()
            db.refresh(participation)

        actual_increment = round(new_progress - old_progress, 2)
        co2_increment = round(actual_increment * challenge.co2_impact_per_unit_kg, 2)

        part_count = (
            db.query(func.count(ChallengeParticipation.id))
            .filter(ChallengeParticipation.challenge_id == challenge_id)
            .scalar()
            or 1
        )

        ch_item = build_challenge_item(challenge, participation, part_count)

        return LogProgressResponse(
            challenge=ch_item,
            new_progress_value=new_progress,
            is_completed=participation.is_completed,
            co2_saved_increment_kg=co2_increment,
        )

    @classmethod
    def leave_challenge(cls, user: User, challenge_id: int, db: Session) -> bool:
        """Leaves a challenge and removes participation for the authenticated user only."""
        participation = (
            db.query(ChallengeParticipation)
            .filter(
                ChallengeParticipation.user_id == user.id,
                ChallengeParticipation.challenge_id == challenge_id,
            )
            .first()
        )

        if not participation:
            return False

        db.delete(participation)
        db.commit()
        return True
