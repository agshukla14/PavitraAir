import json
import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


def strip_control_chars(v: str | None) -> str | None:
    """Strip ASCII non-printable control characters except standard whitespace."""
    if v is None:
        return None
    cleaned = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]", "", str(v))
    return cleaned.strip()


class UserBase(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)

    @field_validator("full_name", mode="before")
    @classmethod
    def sanitize_full_name(cls, v: str | None) -> str | None:
        return strip_control_chars(v)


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
    age_group: str | None = Field(default=None, max_length=50)  # Below 12, 12-17, 18-35, 36-60, Above 60
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default="India", max_length=100)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    household_size: int | None = Field(default=1, ge=1, le=20)
    preferred_language: str = Field(default="en", max_length=5)
    location: str | None = Field(default=None, max_length=120)

    @field_validator("age_group", "city", "state", "country", "location", "preferred_language", mode="before")
    @classmethod
    def clean_text_fields(cls, v: str | None) -> str | None:
        return strip_control_chars(v)


class UserProfileCreate(UserProfileBase):
    pass


class UserProfileUpdate(BaseModel):
    full_name: str | None = Field(None, min_length=2, max_length=255)
    age_group: str | None = Field(None, max_length=50)
    city: str | None = Field(None, max_length=100)
    state: str | None = Field(None, max_length=100)
    country: str | None = Field(None, max_length=100)
    latitude: float | None = Field(None, ge=-90.0, le=90.0)
    longitude: float | None = Field(None, ge=-180.0, le=180.0)
    household_size: int | None = Field(None, ge=1, le=20)
    preferred_language: str | None = Field(None, max_length=5)

    @field_validator("full_name", "age_group", "city", "state", "country", "preferred_language", mode="before")
    @classmethod
    def clean_text_fields(cls, v: str | None) -> str | None:
        return strip_control_chars(v)


class UserProfileResponse(UserProfileBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    onboarding_completed: bool = False
    created_at: datetime
    updated_at: datetime | None = None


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

    id: int | None = None
    user_id: int | None = None
    total_count: int = 1


# --- Lifestyle & Preferences Schemas ---


class LifestylePreferenceBase(BaseModel):
    occupation: str | None = Field(None, max_length=100)
    transportation_method: str | None = Field(None, max_length=100)
    commute_distance: str | None = Field(None, max_length=100)
    outdoor_time: str | None = Field(None, max_length=100)
    exercise_frequency: str | None = Field(None, max_length=100)
    commute_time: str | None = Field(None, max_length=100)
    work_environment: str | None = Field(None, max_length=100)
    has_air_purifier: bool = False
    sustainability_interests: list[str] = []
    environmental_concerns: list[str] = []

    @field_validator(
        "occupation",
        "transportation_method",
        "commute_distance",
        "outdoor_time",
        "exercise_frequency",
        "commute_time",
        "work_environment",
        mode="before",
    )
    @classmethod
    def clean_lifestyle_text(cls, v: str | None) -> str | None:
        return strip_control_chars(v)

    @field_validator("sustainability_interests", "environmental_concerns", mode="before")
    @classmethod
    def parse_list_or_json(cls, v: None | str | list[str]) -> list[str]:
        if v is None:
            return []
        if isinstance(v, list):
            return [strip_control_chars(str(x)) for x in v if str(x).strip()]
        if isinstance(v, str):
            v_str = v.strip()
            if not v_str:
                return []
            if v_str.startswith("["):
                try:
                    parsed = json.loads(v_str)
                    if isinstance(parsed, list):
                        return [strip_control_chars(str(x)) for x in parsed if str(x).strip()]
                except Exception:
                    pass
            return [strip_control_chars(x) for x in v_str.split(",") if x.strip()]
        return []


class LifestylePreferenceUpdate(LifestylePreferenceBase):
    pass


class LifestylePreferenceResponse(LifestylePreferenceBase):
    model_config = ConfigDict(from_attributes=True)

    id: int | None = None
    user_id: int | None = None


# --- Combined User / Auth Responses ---


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime
    profile: UserProfileResponse | None = None
    household: HouseholdMemberResponse | None = None
    lifestyle: LifestylePreferenceResponse | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    refresh_token: str | None = None
    user: UserResponse


class TokenRefreshRequest(BaseModel):
    refresh_token: str | None = None


# --- Onboarding Wizard Schemas ---


class OnboardingStep1(BaseModel):
    full_name: str | None = Field(None, min_length=2, max_length=255)
    age_group: str = Field(..., max_length=50)
    city: str = Field(..., min_length=1, max_length=100)
    state: str | None = Field(None, max_length=100)
    country: str | None = Field("India", max_length=100)
    latitude: float | None = Field(None, ge=-90.0, le=90.0)
    longitude: float | None = Field(None, ge=-180.0, le=180.0)
    household_size: int = Field(..., ge=1, le=20)

    @field_validator("full_name", "age_group", "city", "state", "country", mode="before")
    @classmethod
    def clean_step1_text(cls, v: str | None) -> str | None:
        return strip_control_chars(v)


class OnboardingStep2(BaseModel):
    children_count: int = Field(default=0, ge=0, le=20)
    teenagers_count: int = Field(default=0, ge=0, le=20)
    adults_count: int = Field(default=1, ge=0, le=20)
    elderly_count: int = Field(default=0, ge=0, le=20)


class OnboardingStep3(BaseModel):
    occupation: str = Field(..., min_length=1, max_length=100)
    transportation_method: str = Field(..., min_length=1, max_length=100)
    commute_distance: str = Field(..., min_length=1, max_length=100)
    outdoor_time: str | None = Field(None, max_length=100)
    exercise_frequency: str | None = Field(None, max_length=100)
    commute_time: str | None = Field(None, max_length=100)

    @field_validator(
        "occupation",
        "transportation_method",
        "commute_distance",
        "outdoor_time",
        "exercise_frequency",
        "commute_time",
        mode="before",
    )
    @classmethod
    def clean_step3_text(cls, v: str | None) -> str | None:
        return strip_control_chars(v)


class OnboardingStep4(BaseModel):
    work_environment: str | None = Field(None, max_length=100)
    has_air_purifier: bool = False
    sustainability_interests: list[str] = []
    environmental_concerns: list[str] = []

    @field_validator("work_environment", mode="before")
    @classmethod
    def clean_step4_text(cls, v: str | None) -> str | None:
        return strip_control_chars(v)

    @field_validator("sustainability_interests", "environmental_concerns", mode="before")
    @classmethod
    def clean_step4_lists(cls, v: None | str | list[str]) -> list[str]:
        if v is None:
            return []
        if isinstance(v, list):
            return [strip_control_chars(str(x)) for x in v if str(x).strip()]
        if isinstance(v, str):
            v_str = v.strip()
            if not v_str:
                return []
            if v_str.startswith("["):
                try:
                    parsed = json.loads(v_str)
                    if isinstance(parsed, list):
                        return [strip_control_chars(str(x)) for x in parsed if str(x).strip()]
                except Exception:
                    pass
            return [strip_control_chars(x) for x in v_str.split(",") if x.strip()]
        return []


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
