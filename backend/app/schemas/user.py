from datetime import datetime
import json
import re
from typing import List, Optional, Union
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class UserBase(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)


class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        if not re.search(r"[A-Za-z]", v):
            raise ValueError("Password must contain at least one letter.")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one number.")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


# --- Profile Schemas ---

class UserProfileBase(BaseModel):
    age_group: Optional[str] = None  # Below 12, 12-17, 18-35, 36-60, Above 60
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = "India"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    household_size: Optional[int] = Field(default=1, ge=1, le=30)
    location: Optional[str] = None


class UserProfileCreate(UserProfileBase):
    pass


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=255)
    age_group: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    household_size: Optional[int] = Field(None, ge=1, le=30)


class UserProfileResponse(UserProfileBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    onboarding_completed: bool = False
    created_at: datetime
    updated_at: Optional[datetime] = None


# --- Household Schemas ---

class HouseholdMemberBase(BaseModel):
    children_count: int = Field(default=0, ge=0, le=20)
    teenagers_count: int = Field(default=0, ge=0, le=20)
    adults_count: int = Field(default=1, ge=0, le=20)
    elderly_count: int = Field(default=0, ge=0, le=20)


class HouseholdMemberUpdate(HouseholdMemberBase):
    pass


class HouseholdMemberResponse(HouseholdMemberBase):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    user_id: Optional[int] = None
    total_count: int = 1


# --- Lifestyle & Preferences Schemas ---

class LifestylePreferenceBase(BaseModel):
    occupation: Optional[str] = None
    transportation_method: Optional[str] = None
    commute_distance: Optional[str] = None
    outdoor_time: Optional[str] = None
    exercise_frequency: Optional[str] = None
    commute_time: Optional[str] = None
    work_environment: Optional[str] = None
    has_air_purifier: bool = False
    sustainability_interests: List[str] = []
    environmental_concerns: List[str] = []

    @field_validator("sustainability_interests", "environmental_concerns", mode="before")
    @classmethod
    def parse_list_or_json(cls, v: Union[None, str, List[str]]) -> List[str]:
        if v is None:
            return []
        if isinstance(v, list):
            return [str(x).strip() for x in v if str(x).strip()]
        if isinstance(v, str):
            v_str = v.strip()
            if not v_str:
                return []
            if v_str.startswith("["):
                try:
                    parsed = json.loads(v_str)
                    if isinstance(parsed, list):
                        return [str(x).strip() for x in parsed if str(x).strip()]
                except Exception:
                    pass
            return [x.strip() for x in v_str.split(",") if x.strip()]
        return []


class LifestylePreferenceUpdate(LifestylePreferenceBase):
    pass


class LifestylePreferenceResponse(LifestylePreferenceBase):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    user_id: Optional[int] = None


# --- Combined User / Auth Responses ---

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime
    profile: Optional[UserProfileResponse] = None
    household: Optional[HouseholdMemberResponse] = None
    lifestyle: Optional[LifestylePreferenceResponse] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


# --- Onboarding Wizard Schemas ---

class OnboardingStep1(BaseModel):
    full_name: Optional[str] = None
    age_group: str
    city: str
    state: Optional[str] = None
    country: Optional[str] = "India"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    household_size: int = Field(..., ge=1, le=30)


class OnboardingStep2(BaseModel):
    children_count: int = Field(default=0, ge=0)
    teenagers_count: int = Field(default=0, ge=0)
    adults_count: int = Field(default=1, ge=0)
    elderly_count: int = Field(default=0, ge=0)


class OnboardingStep3(BaseModel):
    occupation: str
    transportation_method: str
    commute_distance: str
    outdoor_time: Optional[str] = None
    exercise_frequency: Optional[str] = None
    commute_time: Optional[str] = None


class OnboardingStep4(BaseModel):
    work_environment: Optional[str] = None
    has_air_purifier: bool = False
    sustainability_interests: List[str] = []
    environmental_concerns: List[str] = []


class OnboardingPayload(BaseModel):
    basic_info: OnboardingStep1
    household: OnboardingStep2
    lifestyle: OnboardingStep3
    environmental: OnboardingStep4

    @model_validator(mode="after")
    def validate_household_consistency(self) -> "OnboardingPayload":
        total_members = (
            self.household.children_count
            + self.household.teenagers_count
            + self.household.adults_count
            + self.household.elderly_count
        )
        if self.basic_info.household_size != total_members:
            raise ValueError(
                f"Household size ({self.basic_info.household_size}) does not match "
                f"the sum of member counts ({total_members}: {self.household.children_count} children, "
                f"{self.household.teenagers_count} teens, {self.household.adults_count} adults, "
                f"{self.household.elderly_count} elderly)."
            )
        return self


class OnboardingStatusResponse(BaseModel):
    onboarding_completed: bool
    user: UserResponse
