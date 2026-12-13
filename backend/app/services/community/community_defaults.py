import logging
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.models.community import ChallengeProgressLog, CommunityChallenge
from app.models.user import User

logger = logging.getLogger("pavitraair.community")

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
        "description": "Switch off car/two-wheeler engine during long traffic signal waits (>20s) for 20 trips.",
        "category": "emission_reduction",
        "target_value": 20.0,
        "unit": "trips",
        "co2_impact_per_unit_kg": 0.22,
        "duration_days": 21,
        "difficulty": "easy",
    },
    {
        "slug": "stubble_free_table",
        "title": "Sustainable Harvest Supporter",
        "description": "Prepare 12 seasonal meals using produce from bio-decomposer certified stubble-free farms.",
        "category": "household",
        "target_value": 12.0,
        "unit": "meals",
        "co2_impact_per_unit_kg": 0.75,
        "duration_days": 30,
        "difficulty": "hard",
    },
    {
        "slug": "wet_mop_crusade",
        "title": "Zero-Resuspension Cleaning",
        "description": "Replace broom sweeping with damp micro-fiber mopping across your home for 14 days straight to stop PM2.5 resuspension.",
        "category": "indoor_air",
        "target_value": 14.0,
        "unit": "days",
        "co2_impact_per_unit_kg": 0.15,
        "duration_days": 21,
        "difficulty": "easy",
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
    "Privacy & Anonymity Assurance: The Community Challenges leaderboard is completely privacy-preserving. "
    "Personal emails, household headcounts, and exact GPS home coordinates are NEVER exposed publicly or transmitted to peers. "
    "Participants appear exclusively as anonymized callsigns (e.g. EcoWarrior_412 or First Name + ID). "
    "Collective savings reflect aggregated mathematical carbon models based on self-reported action completions."
)


def anonymize_display_name(user: User | None, fallback_id: int) -> str:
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


def ensure_seeded_challenges_impl(db: Session) -> None:
    """
    Seeds default challenges if missing from the database.
    Always populates start_date and end_date. Rolls back on failure.
    """
    try:
        existing_slugs: set[str] = {str(s) for (s,) in db.query(CommunityChallenge.slug).all() if s}
        seeded_any = False
        now = datetime.now(UTC)
        for seed in DEFAULT_SEED_CHALLENGES:
            if seed["slug"] not in existing_slugs:
                logger.info(f"Seeding clean-air community challenge: {seed['slug']}")
                duration = int(str(seed.get("duration_days") or 30))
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


def reset_daily_accumulator_impl(db: Session | None = None) -> None:
    """Resets the daily progress log table (useful for test isolation)."""
    if db is not None:
        db.query(ChallengeProgressLog).delete()
        db.commit()
    else:
        from app.core.database import SessionLocal

        with SessionLocal() as session:
            session.query(ChallengeProgressLog).delete()
            session.commit()
