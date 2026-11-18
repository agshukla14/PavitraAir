from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from ..core.database import Base


class UserActivity(Base):
    """
    UserActivity entity tracking sustainable actions and estimated CO2 saved.
    """
    __tablename__ = "user_activities"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    activity_type = Column(String(100), nullable=False)  # e.g., 'EV Commute', 'Mask Usage', 'Indoor Purification'
    activity_description = Column(Text, nullable=True)
    estimated_co2_saved = Column(Float, default=0.0, nullable=False)  # in kg CO2
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="activities")

    def __repr__(self):
        return f"<UserActivity id={self.id} user_id={self.user_id} type='{self.activity_type}' saved={self.estimated_co2_saved}kg>"
