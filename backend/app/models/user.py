from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from ..core.database import Base


class User(Base):
    """
    User entity representing registered users of PavitraAir.
    """

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    household = relationship("HouseholdMember", back_populates="user", uselist=False, cascade="all, delete-orphan")
    lifestyle = relationship("LifestylePreference", back_populates="user", uselist=False, cascade="all, delete-orphan")
    recommendations = relationship("RecommendationRecord", back_populates="user", cascade="all, delete-orphan")
    action_plans = relationship("DailyActionPlan", back_populates="user", cascade="all, delete-orphan")
    indoor_plans = relationship("IndoorGuidancePlan", back_populates="user", cascade="all, delete-orphan")
    sustainability_logs = relationship("SustainabilityActionLog", back_populates="user", cascade="all, delete-orphan")
    challenge_participations = relationship(
        "ChallengeParticipation", back_populates="user", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<User id={self.id} email='{self.email}' full_name='{self.full_name}'>"


class UserProfile(Base):
    """
    UserProfile entity containing demographic, location, and onboarding completion status.
    """

    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    age_group = Column(String(50), nullable=True)  # Below 12, 12-17, 18-35, 36-60, Above 60
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    country = Column(String(100), default="India", nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    household_size = Column(Integer, default=1, nullable=True)
    preferred_language = Column(String(5), nullable=False, default="en")
    onboarding_completed = Column(Boolean, default=False, nullable=False)

    # Retained for backward compatibility
    location = Column(String(255), nullable=True)
    commute_method = Column(String(100), nullable=True)
    lifestyle_preferences = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="profile")

    def __repr__(self):
        return f"<UserProfile id={self.id} user_id={self.user_id} city='{self.city}' completed={self.onboarding_completed}>"


class HouseholdMember(Base):
    """
    Household composition breakdown for personalized family air quality advice.
    """

    __tablename__ = "household_members"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    children_count = Column(Integer, default=0, nullable=False)  # Below 12
    teenagers_count = Column(Integer, default=0, nullable=False)  # 12-17
    adults_count = Column(Integer, default=1, nullable=False)  # 18-60
    elderly_count = Column(Integer, default=0, nullable=False)  # Above 60
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="household")

    @property
    def total_count(self) -> int:
        return (
            int(self.children_count or 0)
            + int(self.teenagers_count or 0)
            + int(self.adults_count or 0)
            + int(self.elderly_count or 0)
        )

    def __repr__(self):
        return (
            f"<HouseholdMember user_id={self.user_id} total={self.total_count} "
            f"(C:{self.children_count}, T:{self.teenagers_count}, A:{self.adults_count}, E:{self.elderly_count})>"
        )


class LifestylePreference(Base):
    """
    Commuting habits, work environment, and sustainability concerns.
    """

    __tablename__ = "lifestyle_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    occupation = Column(String(100), nullable=True)  # Student, Working professional, Work from home, Homemaker, Other
    transportation_method = Column(
        String(100), nullable=True
    )  # Two-wheeler, Car, Public transportation, Walking, Cycling, Other
    commute_distance = Column(String(50), nullable=True)  # Below 5 km, 5-10 km, 10-20 km, Above 20 km
    outdoor_time = Column(String(50), nullable=True)  # Below 1 hour, 1-2 hours, 2-4 hours, Above 4 hours
    exercise_frequency = Column(String(50), nullable=True)  # Daily, 3-5 days/week, 1-2 days/week, Rarely/Never
    commute_time = Column(
        String(50), nullable=True
    )  # Morning rush (7-10 AM), Midday (10 AM-4 PM), Evening rush (4-8 PM), Late night (After 8 PM), Flexible/None
    work_environment = Column(String(50), nullable=True)  # Indoor, Outdoor, Mixed
    has_air_purifier = Column(Boolean, default=False, nullable=False)
    sustainability_interests = Column(Text, nullable=True)  # JSON-encoded array or comma-separated strings
    environmental_concerns = Column(Text, nullable=True)  # JSON-encoded array or comma-separated strings
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="lifestyle")

    def __repr__(self):
        return f"<LifestylePreference user_id={self.user_id} occupation='{self.occupation}' transport='{self.transportation_method}'>"
