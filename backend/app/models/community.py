from datetime import datetime, timedelta

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from ..core.database import Base


class CommunityChallenge(Base):
    """
    CommunityChallenge entity representing collective clean air & sustainability initiatives.
    """

    __tablename__ = "community_challenges"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(100), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)  # 'transport', 'indoor_air', 'household', 'emission_reduction'
    target_value = Column(Float, nullable=False)  # e.g., 10.0 (trips), 7.0 (days)
    unit = Column(String(50), nullable=False)  # 'trips', 'days', 'hours', 'kg CO2e'
    co2_impact_per_unit_kg = Column(Float, default=0.0, nullable=False)
    duration_days = Column(Integer, default=30, nullable=False)
    difficulty = Column(String(20), default="medium", nullable=False)  # 'easy', 'medium', 'challenging'
    is_active = Column(Boolean, default=True, nullable=False)
    start_date = Column(DateTime, default=datetime.utcnow, nullable=True)
    end_date = Column(DateTime, default=lambda: datetime.utcnow() + timedelta(days=30), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    participations = relationship(
        "ChallengeParticipation",
        back_populates="challenge",
        cascade="all, delete-orphan",
    )

    def __repr__(self):
        return f"<CommunityChallenge id={self.id} slug='{self.slug}' title='{self.title}'>"


class ChallengeParticipation(Base):
    """
    ChallengeParticipation tracks user enrollment, logged increments, and completion status.
    """

    __tablename__ = "challenge_participations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    challenge_id = Column(
        Integer, ForeignKey("community_challenges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    progress_value = Column(Float, default=0.0, nullable=False)
    is_completed = Column(Boolean, default=False, nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("user_id", "challenge_id", name="uq_user_challenge"),)

    # Relationships
    user = relationship("User", back_populates="challenge_participations")
    challenge = relationship("CommunityChallenge", back_populates="participations")

    def __repr__(self):
        return (
            f"<ChallengeParticipation id={self.id} user_id={self.user_id} "
            f"challenge_id={self.challenge_id} progress={self.progress_value} completed={self.is_completed}>"
        )


class ChallengeProgressLog(Base):
    """
    ChallengeProgressLog records individual progress increments per challenge and user.
    Used for audit trails and enforcing daily logging caps that persist across restarts
    and multiple worker processes.
    """

    __tablename__ = "challenge_progress_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    challenge_id = Column(
        Integer, ForeignKey("community_challenges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    participation_id = Column(
        Integer, ForeignKey("challenge_participations.id", ondelete="CASCADE"), nullable=True, index=True
    )
    increment = Column(Float, nullable=False)
    logged_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    # Relationships
    user = relationship("User")
    challenge = relationship("CommunityChallenge")
    participation = relationship("ChallengeParticipation")

    def __repr__(self):
        return (
            f"<ChallengeProgressLog id={self.id} user_id={self.user_id} "
            f"challenge_id={self.challenge_id} increment={self.increment}>"
        )
