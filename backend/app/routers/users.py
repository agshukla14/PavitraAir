import json

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.services.users import build_user_response, save_user_onboarding

from ..core.database import get_db
from ..core.deps import get_current_user
from ..models.user import HouseholdMember, LifestylePreference, User, UserProfile
from ..schemas.common import ApiResponse
from ..schemas.user import (
    HouseholdMemberResponse,
    HouseholdMemberUpdate,
    LifestylePreferenceResponse,
    LifestylePreferenceUpdate,
    OnboardingPayload,
    OnboardingStatusResponse,
    UserProfileResponse,
    UserProfileUpdate,
    UserResponse,
)

router = APIRouter(prefix="/users", tags=["Users"])


# ==========================================
# 1. USER PROFILE ENDPOINTS
# ==========================================


@router.get(
    "/profile",
    response_model=ApiResponse[UserProfileResponse],
    status_code=status.HTTP_200_OK,
    summary="Get User Profile",
    description="Retrieve demographic, location, and household size attributes of the authenticated user.",
)
def get_user_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = current_user.profile
    if not profile:
        profile = UserProfile(user_id=current_user.id, household_size=1)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    user_data = build_user_response(current_user)
    return ApiResponse(
        success=True,
        message="User profile retrieved successfully.",
        data=user_data.profile
        or UserProfileResponse(
            id=profile.id,
            user_id=profile.user_id,
            household_size=profile.household_size or 1,
            onboarding_completed=profile.onboarding_completed,
            created_at=profile.created_at,
        ),
    )


@router.put(
    "/profile",
    response_model=ApiResponse[UserResponse],
    status_code=status.HTTP_200_OK,
    summary="Update User Profile",
    description="Update personal attributes, location coordinates, and household size for the authenticated user.",
)
def update_user_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Update full name if supplied
    if payload.full_name and payload.full_name.strip():
        current_user.full_name = payload.full_name.strip()

    profile = current_user.profile
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    if payload.age_group is not None:
        profile.age_group = payload.age_group
    if payload.city is not None:
        profile.city = payload.city
    if payload.state is not None:
        profile.state = payload.state
    if payload.country is not None:
        profile.country = payload.country
    if payload.latitude is not None:
        profile.latitude = payload.latitude
    if payload.longitude is not None:
        profile.longitude = payload.longitude
    if payload.household_size is not None:
        profile.household_size = payload.household_size
    if payload.preferred_language is not None:
        profile.preferred_language = payload.preferred_language

    if profile.city:
        profile.location = f"{profile.city}, {profile.state}" if profile.state else profile.city

    db.commit()
    db.refresh(current_user)

    return ApiResponse(
        success=True,
        message="Profile updated successfully.",
        data=build_user_response(current_user),
    )


# ==========================================
# 2. ONBOARDING WIZARD ENDPOINTS
# ==========================================


@router.get(
    "/onboarding",
    response_model=ApiResponse[OnboardingStatusResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Onboarding Status",
    description="Check whether the authenticated user has completed onboarding and fetch current state.",
)
def get_onboarding_status(current_user: User = Depends(get_current_user)):
    user_data = build_user_response(current_user)
    is_completed = bool(current_user.profile and current_user.profile.onboarding_completed)

    return ApiResponse(
        success=True,
        message="Onboarding status retrieved.",
        data=OnboardingStatusResponse(
            onboarding_completed=is_completed,
            user=user_data,
        ),
    )


@router.post(
    "/onboarding",
    response_model=ApiResponse[UserResponse],
    status_code=status.HTTP_200_OK,
    summary="Submit Multi-Step Onboarding Profile",
    description="Atomically saves basic demographics, household composition, lifestyle habits, and environmental preferences.",
)
def submit_onboarding(
    payload: OnboardingPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updated_user = save_user_onboarding(db=db, user=current_user, payload=payload)
    return ApiResponse(
        success=True,
        message="Onboarding completed successfully! Your lifestyle profile has been saved.",
        data=build_user_response(updated_user),
    )


@router.put(
    "/onboarding",
    response_model=ApiResponse[UserResponse],
    status_code=status.HTTP_200_OK,
    summary="Update Multi-Step Onboarding Profile",
    description="Updates and saves the onboarding configuration.",
)
def update_onboarding(
    payload: OnboardingPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updated_user = save_user_onboarding(db=db, user=current_user, payload=payload)
    return ApiResponse(
        success=True,
        message="Onboarding profile updated successfully.",
        data=build_user_response(updated_user),
    )


# ==========================================
# 3. HOUSEHOLD COMPOSITION ENDPOINTS
# ==========================================


@router.get(
    "/household",
    response_model=ApiResponse[HouseholdMemberResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Household Composition",
    description="Retrieve breakdown of children, teenagers, adults, and elderly family members.",
)
def get_user_household(current_user: User = Depends(get_current_user)):
    user_data = build_user_response(current_user)
    return ApiResponse(
        success=True,
        message="Household composition retrieved.",
        data=user_data.household
        or HouseholdMemberResponse(
            children_count=0,
            teenagers_count=0,
            adults_count=1,
            elderly_count=0,
            total_count=1,
        ),
    )


@router.put(
    "/household",
    response_model=ApiResponse[HouseholdMemberResponse],
    status_code=status.HTTP_200_OK,
    summary="Update Household Composition",
    description="Update the number of household members across age demographics.",
)
def update_user_household(
    payload: HouseholdMemberUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    household = current_user.household
    if not household:
        household = HouseholdMember(user_id=current_user.id)
        db.add(household)

    household.children_count = payload.children_count
    household.teenagers_count = payload.teenagers_count
    household.adults_count = payload.adults_count
    household.elderly_count = payload.elderly_count

    # Sync profile.household_size to match
    profile = current_user.profile
    if profile:
        profile.household_size = household.total_count

    db.commit()
    db.refresh(current_user)

    user_data = build_user_response(current_user)
    return ApiResponse(
        success=True,
        message="Household composition updated successfully.",
        data=user_data.household,
    )


# ==========================================
# 4. LIFESTYLE & PREFERENCES ENDPOINTS
# ==========================================


@router.get(
    "/preferences",
    response_model=ApiResponse[LifestylePreferenceResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Lifestyle Preferences",
    description="Retrieve occupation, commuting mode, outdoor activity duration, and environmental concerns.",
)
def get_user_preferences(current_user: User = Depends(get_current_user)):
    user_data = build_user_response(current_user)
    return ApiResponse(
        success=True,
        message="Lifestyle preferences retrieved.",
        data=user_data.lifestyle or LifestylePreferenceResponse(),
    )


@router.put(
    "/preferences",
    response_model=ApiResponse[LifestylePreferenceResponse],
    status_code=status.HTTP_200_OK,
    summary="Update Lifestyle Preferences",
    description="Update commuting routines, work environment, and sustainability interests.",
)
def update_user_preferences(
    payload: LifestylePreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lifestyle = current_user.lifestyle
    if not lifestyle:
        lifestyle = LifestylePreference(user_id=current_user.id)
        db.add(lifestyle)

    if payload.occupation is not None:
        lifestyle.occupation = payload.occupation
    if payload.transportation_method is not None:
        lifestyle.transportation_method = payload.transportation_method
    if payload.commute_distance is not None:
        lifestyle.commute_distance = payload.commute_distance
    if payload.outdoor_time is not None:
        lifestyle.outdoor_time = payload.outdoor_time
    if payload.exercise_frequency is not None:
        lifestyle.exercise_frequency = payload.exercise_frequency
    if payload.commute_time is not None:
        lifestyle.commute_time = payload.commute_time
    if payload.work_environment is not None:
        lifestyle.work_environment = payload.work_environment

    lifestyle.has_air_purifier = payload.has_air_purifier
    lifestyle.sustainability_interests = json.dumps(payload.sustainability_interests)
    lifestyle.environmental_concerns = json.dumps(payload.environmental_concerns)

    db.commit()
    db.refresh(current_user)

    user_data = build_user_response(current_user)
    return ApiResponse(
        success=True,
        message="Lifestyle preferences updated successfully.",
        data=user_data.lifestyle,
    )
