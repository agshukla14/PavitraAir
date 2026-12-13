from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship

from ..core.database import Base


class IndoorGuidancePlan(Base):
    """
    Persisted indoor air quality guidance records generated for users.
    Scoped by user_id, plan_date (e.g. YYYY-MM-DD), and location.
    Tracks ventilation advisory, purifier strategy, outdoor snapshot, and modeled safety disclosure.
    """

    __tablename__ = "indoor_guidance_plans"
    __table_args__ = (Index("ix_indoor_guidance_plans_user_date", "user_id", "plan_date"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_date = Column(String(20), nullable=False, index=True)
    location_name = Column(String(100), nullable=False)
    ventilation_status = Column(
        String(50), nullable=False
    )  # 'Keep Sealed', 'Brief Cross-Ventilation Window', 'Purifier Recirculation Mode'
    ventilation_summary = Column(Text, nullable=True)
    purifier_strategy_summary = Column(Text, nullable=True)
    overall_status = Column(String(50), nullable=True)
    generation_source = Column(String(50), nullable=False)  # 'gemini' or 'rule_based_fallback'
    environmental_context = Column(Text, nullable=True)  # JSON-encoded outdoor snapshot
    safety_disclosure = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="indoor_plans")
    items = relationship(
        "IndoorActionItem",
        back_populates="plan",
        cascade="all, delete-orphan",
        order_by="IndoorActionItem.order_index",
    )

    def __repr__(self):
        return f"<IndoorGuidancePlan id={self.id} user_id={self.user_id} date='{self.plan_date}' vent='{self.ventilation_status}'>"


class IndoorActionItem(Base):
    """
    Actionable checklist item in a user's indoor air quality guidance plan.
    Grouped across 4 zones: 'kitchen', 'bedroom', 'living_area', 'cleaning'.
    Includes completion toggle, priority, action step, and scientific rationale.
    """

    __tablename__ = "indoor_action_items"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(Integer, ForeignKey("indoor_guidance_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    zone = Column(String(50), nullable=False, index=True)  # 'kitchen', 'bedroom', 'living_area', 'cleaning'
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    action = Column(Text, nullable=True)
    rationale = Column(Text, nullable=True)
    priority = Column(String(20), nullable=False)  # 'high', 'medium', 'low'
    is_completed = Column(Boolean, default=False, nullable=False)
    order_index = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    plan = relationship("IndoorGuidancePlan", back_populates="items")

    def __repr__(self):
        return f"<IndoorActionItem id={self.id} zone='{self.zone}' completed={self.is_completed} title='{self.title[:20]}'>"
