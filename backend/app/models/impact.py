from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship

from ..core.database import Base


class SustainabilityActionLog(Base):
    """
    Persisted sustainability action records logged by users.
    Tracks sustainable transit switches, active mobility, distance (km),
    and deterministically computed CO2 savings (kg CO2e).
    """

    __tablename__ = "sustainability_action_logs"
    __table_args__ = (Index("ix_sustainability_logs_user_logged_at", "user_id", "logged_at"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    action_type = Column(
        String(50), nullable=False, default="commute_switch"
    )  # commute_switch, active_travel, carpooling, remote_work
    title = Column(String(255), nullable=False)
    baseline_mode = Column(String(50), nullable=False)  # petrol_car, diesel_car, two_wheeler
    switched_mode = Column(
        String(50), nullable=False
    )  # metro_rail, diesel_bus, electric_vehicle, cycling, walking, carpool
    distance_km = Column(Float, nullable=False)
    co2_saved_kg = Column(Float, nullable=False)
    note = Column(Text, nullable=True)
    logged_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="sustainability_logs")

    def __repr__(self):
        return f"<SustainabilityActionLog id={self.id} user_id={self.user_id} saved_kg={self.co2_saved_kg}>"
