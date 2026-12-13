from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from ..core.database import Base


class RecommendationRecord(Base):
    """
    Persisted recommendation history records generated for users.
    Tracks whether output originated from Gemini AI or rule-based fallback.
    """

    __tablename__ = "recommendation_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    summary = Column(Text, nullable=True)
    recommendation_data = Column(Text, nullable=False)  # JSON-encoded list of recommendations
    generation_source = Column(String(50), nullable=False)  # 'gemini' or 'rule_based_fallback'
    environmental_context = Column(Text, nullable=True)  # JSON-encoded environmental snapshot (AQI, PM2.5, Weather)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    # Relationships
    user = relationship("User", back_populates="recommendations")

    def __repr__(self):
        return f"<RecommendationRecord id={self.id} user_id={self.user_id} source='{self.generation_source}'>"
