from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.community import ChallengeParticipation, CommunityChallenge
from app.models.user import User
from app.schemas.community import (
    CommunityChallengeItem,
    CommunityCollectiveImpact,
    LeaderboardEntry,
    UserParticipationItem,
)
from app.utils.constants import TREE_SEEDLING_KG_CO2_10YR

from .community_defaults import anonymize_display_name

COLLECTIVE_IMPACT_DISCLAIMER = (
    "Collective impact metrics represent aggregated calculations across self-reported community challenge progress. "
    f"1 tree seedling equivalent ≈ {TREE_SEEDLING_KG_CO2_10YR:.1f} kg CO₂ sequestered over 10 years of urban growth (US EPA benchmark)."
)


def build_challenge_item(
    challenge: CommunityChallenge,
    participation: ChallengeParticipation | None,
    participant_count: int,
) -> CommunityChallengeItem:
    """Builds a standardized CommunityChallengeItem schema from DB models."""
    user_part_item = None
    if participation:
        pct = (
            round((participation.progress_value / challenge.target_value) * 100.0, 1)
            if challenge.target_value > 0
            else 0.0
        )
        co2_saved = round(participation.progress_value * challenge.co2_impact_per_unit_kg, 2)
        user_part_item = UserParticipationItem(
            participation_id=participation.id,
            progress_value=participation.progress_value,
            target_value=challenge.target_value,
            unit=challenge.unit,
            progress_percentage=min(100.0, pct),
            is_completed=participation.is_completed,
            co2_saved_kg=co2_saved,
            joined_at=participation.joined_at,
            completed_at=participation.completed_at,
        )

    total_potential_co2 = round(challenge.target_value * challenge.co2_impact_per_unit_kg, 2)

    return CommunityChallengeItem(
        id=challenge.id,
        slug=challenge.slug,
        title=challenge.title,
        description=challenge.description,
        category=challenge.category,
        target_value=challenge.target_value,
        unit=challenge.unit,
        co2_impact_per_unit_kg=challenge.co2_impact_per_unit_kg,
        total_co2_potential_kg=total_potential_co2,
        duration_days=challenge.duration_days,
        difficulty=challenge.difficulty,
        is_active=challenge.is_active,
        participant_count=participant_count,
        user_participation=user_part_item,
    )


def compute_collective_impact(
    db: Session,
    all_participations: list[tuple[ChallengeParticipation, CommunityChallenge]],
) -> CommunityCollectiveImpact:
    """Computes aggregated community impact numbers from active participations."""
    total_completed = sum(1 for p, _ in all_participations if p.is_completed)
    active_enrollments = len(all_participations)

    total_co2_saved = round(
        sum(p.progress_value * ch.co2_impact_per_unit_kg for p, ch in all_participations),
        1,
    )

    distinct_members_count = db.query(func.count(func.distinct(ChallengeParticipation.user_id))).scalar() or 0
    total_users_count = db.query(func.count(User.id)).scalar() or 1
    total_members = max(distinct_members_count, total_users_count)

    tree_seedlings = round(total_co2_saved / TREE_SEEDLING_KG_CO2_10YR, 1)

    return CommunityCollectiveImpact(
        total_members=total_members,
        active_enrollments=active_enrollments,
        total_completed_challenges=total_completed,
        total_co2_saved_kg=total_co2_saved,
        tree_seedlings_equivalent=tree_seedlings,
        impact_disclaimer=COLLECTIVE_IMPACT_DISCLAIMER,
    )


def compute_leaderboard(
    db: Session,
    all_participations: list[tuple[ChallengeParticipation, CommunityChallenge]],
    current_user: User,
) -> tuple[list[LeaderboardEntry], int | None]:
    """Computes privacy-safe leaderboard ranking by CO2 saved and completed challenges."""
    user_totals: dict[int, dict[str, Any]] = {}
    for part, ch in all_participations:
        uid = part.user_id
        if uid not in user_totals:
            user_totals[uid] = {
                "user_id": uid,
                "completed_challenges": 0,
                "active_challenges": 0,
                "total_co2_saved_kg": 0.0,
            }
        user_totals[uid]["active_challenges"] += 1
        if part.is_completed:
            user_totals[uid]["completed_challenges"] += 1
        user_totals[uid]["total_co2_saved_kg"] += part.progress_value * ch.co2_impact_per_unit_kg

    all_users = {u.id: u for u in db.query(User).filter(User.id.in_(list(user_totals.keys()))).all()}

    raw_leaderboard = []
    for uid, stats in user_totals.items():
        user_obj = all_users.get(uid)
        callsign = anonymize_display_name(user_obj, uid)
        raw_leaderboard.append(
            {
                "user_id": uid,
                "display_name": callsign,
                "completed_challenges": stats["completed_challenges"],
                "active_challenges": stats["active_challenges"],
                "total_co2_saved_kg": round(stats["total_co2_saved_kg"], 1),
                "is_current_user": bool(uid == current_user.id),
            }
        )

    if current_user.id not in user_totals:
        raw_leaderboard.append(
            {
                "user_id": current_user.id,
                "display_name": anonymize_display_name(current_user, current_user.id),
                "completed_challenges": 0,
                "active_challenges": 0,
                "total_co2_saved_kg": 0.0,
                "is_current_user": True,
            }
        )

    raw_leaderboard.sort(
        key=lambda x: (x["total_co2_saved_kg"], x["completed_challenges"]),
        reverse=True,
    )

    leaderboard_entries: list[LeaderboardEntry] = []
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

    top_leaderboard = leaderboard_entries[:25]
    return top_leaderboard, current_user_rank
