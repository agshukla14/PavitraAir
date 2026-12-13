from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship

from ..core.database import Base


class DailyActionPlan(Base):
    """
    Persisted daily action plan records generated for users.
    Scoped by user_id and plan_date (e.g., YYYY-MM-DD) and location.
    Tracks overall summary, environmental snapshot, and generation source.
    """

    __tablename__ = "daily_action_plans"
    __table_args__ = (Index("ix_daily_action_plans_user_date", "user_id", "plan_date"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_date = Column(String(20), nullable=False, index=True)
    location_name = Column(String(100), nullable=False)
    summary = Column(Text, nullable=True)
    overall_status = Column(String(50), nullable=True)
    generation_source = Column(String(50), nullable=False)  # 'gemini' or 'rule_based_fallback'
    environmental_context = Column(Text, nullable=True)  # JSON-encoded environmental snapshot
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="action_plans")
    items = relationship(
        "DailyActionItem",
        back_populates="plan",
        cascade="all, delete-orphan",
        order_by="DailyActionItem.order_index",
    )

    def __repr__(self):
        return f"<DailyActionPlan id={self.id} user_id={self.user_id} date='{self.plan_date}' source='{self.generation_source}'>"


class DailyActionItem(Base):
    """
    Actionable checklist item in a user's daily plan.
    Grouped into time slots: 'morning', 'afternoon', or 'evening'.
    Includes completion toggle, priority, category, and timing rationale.
    """

    __tablename__ = "daily_action_items"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(Integer, ForeignKey("daily_action_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    time_slot = Column(String(30), nullable=False, index=True)  # 'morning', 'afternoon', 'evening'
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)  # 'commute', 'outdoor_window', 'indoor_air', 'household', 'exercise'
    priority = Column(String(20), nullable=False)  # 'high', 'medium', 'low'
    action = Column(Text, nullable=True)
    timing_reason = Column(Text, nullable=True)
    is_completed = Column(Boolean, default=False, nullable=False)
    order_index = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    plan = relationship("DailyActionPlan", back_populates="items")

    def __repr__(self):
        return f"<DailyActionItem id={self.id} slot='{self.time_slot}' completed={self.is_completed} title='{self.title[:20]}'>"
