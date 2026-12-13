import json

from sqlalchemy.orm import Session

from app.models.user import HouseholdMember, LifestylePreference, User, UserProfile
from app.schemas.user import (
    HouseholdMemberResponse,
    LifestylePreferenceResponse,
    OnboardingPayload,
    UserProfileResponse,
    UserResponse,
)


def build_user_response(user: User) -> UserResponse:
    """
    Construct a complete serialized UserResponse including profile, household, and lifestyle.
    """
    profile_resp: UserProfileResponse | None = None
    if user.profile:
        profile_resp = UserProfileResponse(
            id=user.profile.id,
            user_id=user.profile.user_id,
            age_group=user.profile.age_group,
            city=user.profile.city,
            state=user.profile.state,
            country=user.profile.country or "India",
            latitude=user.profile.latitude,
            longitude=user.profile.longitude,
            household_size=user.profile.household_size or 1,
            preferred_language=getattr(user.profile, "preferred_language", "en") or "en",
            onboarding_completed=bool(user.profile.onboarding_completed),
            location=user.profile.location
            or (f"{user.profile.city}, {user.profile.state}" if user.profile.city else None),
            created_at=user.profile.created_at,
            updated_at=user.profile.updated_at,
        )

    household_resp: HouseholdMemberResponse | None = None
    if user.household:
        household_resp = HouseholdMemberResponse(
            id=user.household.id,
            user_id=user.household.user_id,
            children_count=user.household.children_count or 0,
            teenagers_count=user.household.teenagers_count or 0,
            adults_count=user.household.adults_count or 0,
            elderly_count=user.household.elderly_count or 0,
            total_count=user.household.total_count,
        )

    lifestyle_resp: LifestylePreferenceResponse | None = None
    if user.lifestyle:
        lifestyle_resp = LifestylePreferenceResponse(
            id=user.lifestyle.id,
            user_id=user.lifestyle.user_id,
            occupation=user.lifestyle.occupation,
            transportation_method=user.lifestyle.transportation_method,
            commute_distance=user.lifestyle.commute_distance,
            outdoor_time=user.lifestyle.outdoor_time,
            exercise_frequency=user.lifestyle.exercise_frequency,
            commute_time=user.lifestyle.commute_time,
            work_environment=user.lifestyle.work_environment,
            has_air_purifier=bool(user.lifestyle.has_air_purifier),
            sustainability_interests=user.lifestyle.sustainability_interests or [],
            environmental_concerns=user.lifestyle.environmental_concerns or [],
        )

    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        created_at=user.created_at,
        profile=profile_resp,
        household=household_resp,
        lifestyle=lifestyle_resp,
    )


def save_user_onboarding(db: Session, user: User, payload: OnboardingPayload) -> User:
    """
    Save multi-step onboarding data atomically across UserProfile, HouseholdMember, and LifestylePreference.
    """
    # 1. Update User basic info
    if payload.basic_info.full_name and payload.basic_info.full_name.strip():
        user.full_name = payload.basic_info.full_name.strip()

    # 2. Update or create UserProfile
    profile = user.profile
    if not profile:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    profile.age_group = payload.basic_info.age_group
    profile.city = payload.basic_info.city
    profile.state = payload.basic_info.state
    profile.country = payload.basic_info.country or "India"
    profile.latitude = payload.basic_info.latitude
    profile.longitude = payload.basic_info.longitude
    profile.household_size = payload.basic_info.household_size
    profile.location = f"{profile.city}, {profile.state}" if profile.state else profile.city
    profile.onboarding_completed = True

    # 3. Update or create HouseholdMember
    household = user.household
    if not household:
        household = HouseholdMember(user_id=user.id)
        db.add(household)

    household.children_count = payload.household.children_count
    household.teenagers_count = payload.household.teenagers_count
    household.adults_count = payload.household.adults_count
    household.elderly_count = payload.household.elderly_count

    # 4. Update or create LifestylePreference
    lifestyle = user.lifestyle
    if not lifestyle:
        lifestyle = LifestylePreference(user_id=user.id)
        db.add(lifestyle)

    lifestyle.occupation = payload.lifestyle.occupation
    lifestyle.transportation_method = payload.lifestyle.transportation_method
    lifestyle.commute_distance = payload.lifestyle.commute_distance
    lifestyle.outdoor_time = payload.lifestyle.outdoor_time
    lifestyle.exercise_frequency = payload.lifestyle.exercise_frequency
    lifestyle.commute_time = payload.lifestyle.commute_time

    lifestyle.work_environment = payload.environmental.work_environment
    lifestyle.has_air_purifier = payload.environmental.has_air_purifier
    lifestyle.sustainability_interests = json.dumps(payload.environmental.sustainability_interests)
    lifestyle.environmental_concerns = json.dumps(payload.environmental.environmental_concerns)

    # Commit atomic transaction
    db.commit()
    db.refresh(user)
    return user
