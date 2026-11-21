import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..models.user import User
from ..models.community import CommunityChallenge, ChallengeParticipation
from ..schemas.community import (
    CommunityChallengeItem,
    UserParticipationItem,
    CommunityCollectiveImpact,
    LeaderboardEntry,
    CommunityOverviewResponse,
    LogProgressResponse,
)

logger = logging.getLogger("pavitraair.community")

# ============================================================================
# Curated Seed Clean-Air & Climate Challenges
# ============================================================================

DEFAULT_SEED_CHALLENGES = [
    {
        "slug": "metro_master",
        "title": "Metro Commuter Streak",
        "description": "Shift 10 commuting journeys from solo private vehicles to electric rapid rail transit.",
        "category": "transport",
        "target_value": 10.0,
        "unit": "trips",
        "co2_impact_per_unit_kg": 1.86,
        "duration_days": 30,
        "difficulty": "easy",
    },
    {
        "slug": "wfh_hero",
        "title": "Remote Work Smog Shield",
        "description": "Eliminate 8 days of vehicular rush-hour travel by telecommuting and running a home clean-air space.",
        "category": "transport",
        "target_value": 8.0,
        "unit": "days",
        "co2_impact_per_unit_kg": 4.08,
        "duration_days": 30,
        "difficulty": "medium",
    },
    {
        "slug": "clean_sleep_sanctuary",
        "title": "Clean Sleep Sanctuary Week",
        "description": "Seal bedroom windows before dusk, damp-mop floors, and pre-run your bedroom sleep sanctuary for 7 nights.",
        "category": "indoor_air",
        "target_value": 7.0,
        "unit": "nights",
        "co2_impact_per_unit_kg": 0.50,
        "duration_days": 14,
        "difficulty": "easy",
    },
    {
        "slug": "active_mile_hero",
        "title": "Zero-Tailpipe Short Trips",
        "description": "Replace 15 motor vehicle errands under 3 km with human-powered cycling or walking during healthy AQI hours.",
        "category": "transport",
        "target_value": 15.0,
        "unit": "trips",
        "co2_impact_per_unit_kg": 0.85,
        "duration_days": 30,
        "difficulty": "medium",
    },
    {
        "slug": "anti_idling_champion",
        "title": "No-Idling Traffic Defender",
        "description": "Cut engine ignition at red lights longer than 20 seconds and railway crossings to eliminate idle toxic exhaust.",
        "category": "emission_reduction",
        "target_value": 20.0,
        "unit": "sessions",
        "co2_impact_per_unit_kg": 0.35,
        "duration_days": 30,
        "difficulty": "easy",
    },
    {
        "slug": "damp_microfiber_week",
        "title": "Microfiber Damp Dusting Routine",
        "description": "Eliminate broom dry-sweeping resuspension by damp-wiping hard floors and living area surfaces 10 times.",
        "category": "indoor_air",
        "target_value": 10.0,
        "unit": "sessions",
        "co2_impact_per_unit_kg": 0.20,
        "duration_days": 21,
        "difficulty": "easy",
    },
    {
        "slug": "carpool_collective",
        "title": "Carpool Coalition (2+ Riders)",
        "description": "Share private car journeys with a colleague or neighbor 12 times to cut vehicle trips and emissions by half.",
        "category": "transport",
        "target_value": 12.0,
        "unit": "trips",
        "co2_impact_per_unit_kg": 1.02,
        "duration_days": 30,
        "difficulty": "medium",
    },
    {
        "slug": "ev_charging_shift",
        "title": "Off-Peak EV Power Shift",
        "description": "Charge your electric two-wheeler or EV exclusively during off-peak overnight hours for 15 charging sessions.",
        "category": "household",
        "target_value": 15.0,
        "unit": "charges",
        "co2_impact_per_unit_kg": 1.20,
        "duration_days": 30,
        "difficulty": "medium",
    },
]

PRIVACY_ASSURANCE_TEXT = (
    "Privacy Protection Guarantee: PavitraAir community leaderboards only surface anonymized public callsigns "
    "(e.g., 'First Name + Initial'). Personal email addresses, GPS coordinates, household composition, health status, "
    "and private profile preferences are strictly protected and never shared with the community."
)

COLLECTIVE_IMPACT_DISCLAIMER = (
    "Collective impact represents estimated cumulative carbon abatement calculated using empirical Central "
    "Electricity Authority (CEA) and IPCC parameters across all verified community challenge milestones."
)


def anonymize_display_name(user: Optional[User], fallback_id: int) -> str:
    """
    Transforms a user's full name into a privacy-safe public callsign (e.g. 'Ayush S.' or 'EcoMember #ID').
    Strictly prevents leaking email addresses, locations, or sensitive user identity.
    """
    if not user or not user.full_name:
        return f"EcoMember #{fallback_id}"

    parts = user.full_name.strip().split()
    if len(parts) >= 2:
        return f"{parts[0]} {parts[-1][0].upper()}."
    elif len(parts) == 1 and parts[0]:
        return f"{parts[0]} M."
    return f"EcoMember #{fallback_id}"


class CommunityEngine:
    """
    Orchestrates community challenges, user enrollments, progress tracking,
    aggregated impact calculations, and privacy-safe leaderboards.
    """

    @classmethod
    def ensure_seeded_challenges(cls, db: Session) -> None:
        """
        Seeds default challenges if missing from the database.
        Always populates start_date and end_date. Rolls back on failure.
        """
        try:
            existing_slugs = {c.slug for c in db.query(CommunityChallenge.slug).all() if c.slug}
            seeded_any = False
            now = datetime.now(timezone.utc)
            for seed in DEFAULT_SEED_CHALLENGES:
                if seed["slug"] not in existing_slugs:
                    logger.info(f"Seeding clean-air community challenge: {seed['slug']}")
                    duration = int(seed.get("duration_days", 30))
                    start_dt = now
                    end_dt = now + timedelta(days=duration)
                    challenge = CommunityChallenge(
                        slug=seed["slug"],
                        title=seed["title"],
                        description=seed["description"],
                        category=seed["category"],
                        target_value=seed["target_value"],
                        unit=seed["unit"],
                        co2_impact_per_unit_kg=seed["co2_impact_per_unit_kg"],
                        duration_days=duration,
                        difficulty=seed["difficulty"],
                        is_active=True,
                        start_date=start_dt,
                        end_date=end_dt,
                    )
                    db.add(challenge)
                    seeded_any = True
            if seeded_any:
                db.commit()
        except Exception as e:
            logger.error(f"Failed to auto-seed community challenges: {e}", exc_info=True)
            db.rollback()
            raise

    @classmethod
    def get_community_overview(cls, user: User, db: Session) -> CommunityOverviewResponse:
        """
        Computes collective community stats, annotates challenges with user's join status,
        and constructs a privacy-safe leaderboard.
        """
        cls.ensure_seeded_challenges(db)

        # 1. Fetch all active challenges
        challenges = db.query(CommunityChallenge).filter(CommunityChallenge.is_active == True).all()

        # Fetch all participations for the current user
        user_parts = {
            p.challenge_id: p
            for p in db.query(ChallengeParticipation).filter(ChallengeParticipation.user_id == user.id).all()
        }

        # Participant counts per challenge
        participant_counts = dict(
            db.query(
                ChallengeParticipation.challenge_id,
                func.count(ChallengeParticipation.id),
            )
            .group_by(ChallengeParticipation.challenge_id)
            .all()
        )

        challenge_items: List[CommunityChallengeItem] = []
        for ch in challenges:
            p = user_parts.get(ch.id)
            user_part_item = None
            if p:
                pct = round((p.progress_value / ch.target_value) * 100.0, 1) if ch.target_value > 0 else 0.0
                co2_saved = round(p.progress_value * ch.co2_impact_per_unit_kg, 2)
                user_part_item = UserParticipationItem(
                    participation_id=p.id,
                    progress_value=p.progress_value,
                    target_value=ch.target_value,
                    unit=ch.unit,
                    progress_percentage=min(100.0, pct),
                    is_completed=p.is_completed,
                    co2_saved_kg=co2_saved,
                    joined_at=p.joined_at,
                    completed_at=p.completed_at,
                )

            total_potential_co2 = round(ch.target_value * ch.co2_impact_per_unit_kg, 2)

            challenge_items.append(
                CommunityChallengeItem(
                    id=ch.id,
                    slug=ch.slug,
                    title=ch.title,
                    description=ch.description,
                    category=ch.category,
                    target_value=ch.target_value,
                    unit=ch.unit,
                    co2_impact_per_unit_kg=ch.co2_impact_per_unit_kg,
                    total_co2_potential_kg=total_potential_co2,
                    duration_days=ch.duration_days,
                    difficulty=ch.difficulty,
                    is_active=ch.is_active,
                    participant_count=participant_counts.get(ch.id, 0),
                    user_participation=user_part_item,
                )
            )

        # 2. Aggregated Collective Impact
        all_participations = (
            db.query(ChallengeParticipation, CommunityChallenge)
            .join(CommunityChallenge, ChallengeParticipation.challenge_id == CommunityChallenge.id)
            .all()
        )

        total_completed = sum(1 for p, _ in all_participations if p.is_completed)
        active_enrollments = len(all_participations)

        # Sum of progress_value * co2_impact_per_unit_kg
        total_co2_saved = round(
            sum(p.progress_value * ch.co2_impact_per_unit_kg for p, ch in all_participations),
            1,
        )

        distinct_members_count = db.query(func.count(func.distinct(ChallengeParticipation.user_id))).scalar() or 0
        total_users_count = db.query(func.count(User.id)).scalar() or 1
        total_members = max(distinct_members_count, total_users_count)

        tree_seedlings = round(total_co2_saved / 21.77, 1)

        collective_impact = CommunityCollectiveImpact(
            total_members=total_members,
            active_enrollments=active_enrollments,
            total_completed_challenges=total_completed,
            total_co2_saved_kg=total_co2_saved,
            tree_seedlings_equivalent=tree_seedlings,
            impact_disclaimer=COLLECTIVE_IMPACT_DISCLAIMER,
        )

        # 3. Privacy-Safe Leaderboard
        # Group by user_id to compute total_co2_saved and completed_challenges
        user_stats: Dict[int, Dict[str, Any]] = {}
        for p, ch in all_participations:
            uid = p.user_id
            if uid not in user_stats:
                user_stats[uid] = {
                    "user_id": uid,
                    "completed_challenges": 0,
                    "active_challenges": 0,
                    "total_co2_saved_kg": 0.0,
                }
            if p.is_completed:
                user_stats[uid]["completed_challenges"] += 1
            else:
                user_stats[uid]["active_challenges"] += 1
            user_stats[uid]["total_co2_saved_kg"] += round(p.progress_value * ch.co2_impact_per_unit_kg, 2)

        # Fetch users to construct privacy names
        users_in_stats = {u.id: u for u in db.query(User).filter(User.id.in_(list(user_stats.keys()))).all()}

        # Build raw leaderboard entries
        raw_leaderboard = []
        for uid, stats in user_stats.items():
            u_obj = users_in_stats.get(uid)
            display_name = anonymize_display_name(u_obj, uid)
            raw_leaderboard.append({
                "user_id": uid,
                "display_name": display_name,
                "completed_challenges": stats["completed_challenges"],
                "active_challenges": stats["active_challenges"],
                "total_co2_saved_kg": round(stats["total_co2_saved_kg"], 1),
                "is_current_user": bool(uid == user.id),
            })

        # Ensure current user is present even if they have 0 participations yet
        if user.id not in user_stats:
            raw_leaderboard.append({
                "user_id": user.id,
                "display_name": anonymize_display_name(user, user.id),
                "completed_challenges": 0,
                "active_challenges": 0,
                "total_co2_saved_kg": 0.0,
                "is_current_user": True,
            })

        # Sort by total_co2_saved_kg desc, completed_challenges desc
        raw_leaderboard.sort(
            key=lambda x: (x["total_co2_saved_kg"], x["completed_challenges"]),
            reverse=True,
        )

        leaderboard_entries: List[LeaderboardEntry] = []
        current_user_rank = None
        for idx, entry in enumerate(raw_leaderboard, start=1):
            if entry["is_current_user"]:
                current_user_rank = idx
            leaderboard_entries.append(
                LeaderboardEntry(
                    rank=idx,
                    user_id=entry["user_id"],
                    display_name=entry["display_name"],
                    completed_challenges=entry["completed_challenges"],
                    active_challenges=entry["active_challenges"],
                    total_co2_saved_kg=entry["total_co2_saved_kg"],
                    is_current_user=entry["is_current_user"],
                )
            )

        # Cap top 25 for public leaderboard
        top_leaderboard = leaderboard_entries[:25]

        # If current user is outside top 25, ensure they see their rank
        return CommunityOverviewResponse(
            collective_impact=collective_impact,
            challenges=challenge_items,
            leaderboard=top_leaderboard,
            current_user_rank=current_user_rank,
            privacy_assurance=PRIVACY_ASSURANCE_TEXT,
        )

    @classmethod
    def join_challenge(cls, user: User, challenge_id: int, db: Session) -> CommunityChallengeItem:
        """
        Enrolls user in the requested challenge. Idempotent if already joined.
        """
        cls.ensure_seeded_challenges(db)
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
                joined_at=datetime.now(timezone.utc),
            )
            db.add(existing_part)
            db.commit()
            db.refresh(existing_part)

        part_count = (
            db.query(func.count(ChallengeParticipation.id))
            .filter(ChallengeParticipation.challenge_id == challenge_id)
            .scalar() or 1
        )

        pct = round((existing_part.progress_value / challenge.target_value) * 100.0, 1) if challenge.target_value > 0 else 0.0
        co2_saved = round(existing_part.progress_value * challenge.co2_impact_per_unit_kg, 2)

        return CommunityChallengeItem(
            id=challenge.id,
            slug=challenge.slug,
            title=challenge.title,
            description=challenge.description,
            category=challenge.category,
            target_value=challenge.target_value,
            unit=challenge.unit,
            co2_impact_per_unit_kg=challenge.co2_impact_per_unit_kg,
            total_co2_potential_kg=round(challenge.target_value * challenge.co2_impact_per_unit_kg, 2),
            duration_days=challenge.duration_days,
            difficulty=challenge.difficulty,
            is_active=challenge.is_active,
            participant_count=part_count,
            user_participation=UserParticipationItem(
                participation_id=existing_part.id,
                progress_value=existing_part.progress_value,
                target_value=challenge.target_value,
                unit=challenge.unit,
                progress_percentage=min(100.0, pct),
                is_completed=existing_part.is_completed,
                co2_saved_kg=co2_saved,
                joined_at=existing_part.joined_at,
                completed_at=existing_part.completed_at,
            ),
        )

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
        """
        cls.ensure_seeded_challenges(db)
        challenge = db.query(CommunityChallenge).filter(CommunityChallenge.id == challenge_id).first()
        if not challenge:
            raise ValueError(f"Challenge with ID {challenge_id} not found.")

        participation = (
            db.query(ChallengeParticipation)
            .filter(
                ChallengeParticipation.user_id == user.id,
                ChallengeParticipation.challenge_id == challenge_id,
            )
            .first()
        )

        if not participation:
            # Auto-enroll if logging progress directly
            participation = ChallengeParticipation(
                user_id=user.id,
                challenge_id=challenge_id,
                progress_value=0.0,
                is_completed=False,
                joined_at=datetime.now(timezone.utc),
            )
            db.add(participation)
            db.flush()

        old_progress = participation.progress_value
        new_progress = min(challenge.target_value, round(old_progress + increment, 2))
        participation.progress_value = new_progress

        is_now_completed = bool(new_progress >= challenge.target_value)
        if is_now_completed and not participation.is_completed:
            participation.is_completed = True
            participation.completed_at = datetime.now(timezone.utc)

        participation.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(participation)

        actual_increment = round(new_progress - old_progress, 2)
        co2_increment = round(actual_increment * challenge.co2_impact_per_unit_kg, 2)

        part_count = (
            db.query(func.count(ChallengeParticipation.id))
            .filter(ChallengeParticipation.challenge_id == challenge_id)
            .scalar() or 1
        )

        pct = round((participation.progress_value / challenge.target_value) * 100.0, 1) if challenge.target_value > 0 else 0.0
        total_co2_saved = round(participation.progress_value * challenge.co2_impact_per_unit_kg, 2)

        ch_item = CommunityChallengeItem(
            id=challenge.id,
            slug=challenge.slug,
            title=challenge.title,
            description=challenge.description,
            category=challenge.category,
            target_value=challenge.target_value,
            unit=challenge.unit,
            co2_impact_per_unit_kg=challenge.co2_impact_per_unit_kg,
            total_co2_potential_kg=round(challenge.target_value * challenge.co2_impact_per_unit_kg, 2),
            duration_days=challenge.duration_days,
            difficulty=challenge.difficulty,
            is_active=challenge.is_active,
            participant_count=part_count,
            user_participation=UserParticipationItem(
                participation_id=participation.id,
                progress_value=participation.progress_value,
                target_value=challenge.target_value,
                unit=challenge.unit,
                progress_percentage=min(100.0, pct),
                is_completed=participation.is_completed,
                co2_saved_kg=total_co2_saved,
                joined_at=participation.joined_at,
                completed_at=participation.completed_at,
            ),
        )

        return LogProgressResponse(
            challenge=ch_item,
            new_progress_value=new_progress,
            is_completed=participation.is_completed,
            co2_saved_increment_kg=co2_increment,
        )

    @classmethod
    def leave_challenge(cls, user: User, challenge_id: int, db: Session) -> bool:
        """
        Leaves a challenge and removes participation for the authenticated user only.
        """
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
