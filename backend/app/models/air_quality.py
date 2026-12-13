from datetime import datetime

from sqlalchemy import Column, DateTime, Float, Integer, String

from ..core.database import Base


class AirQualityRecord(Base):
    """
    AirQualityRecord entity representing environmental measurements and atmospheric model estimates.
    """

    __tablename__ = "air_quality_records"

    id = Column(Integer, primary_key=True, index=True)
    location = Column(String(255), index=True, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    aqi = Column(Integer, nullable=False)
    aqi_system = Column(String(50), default="US AQI", nullable=False)
    pm25 = Column(Float, nullable=False)
    pm10 = Column(Float, nullable=False)
    co = Column(Float, nullable=True)
    no2 = Column(Float, nullable=True)
    so2 = Column(Float, nullable=True)
    o3 = Column(Float, nullable=True)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    wind_speed = Column(Float, nullable=True)
    wind_direction = Column(Float, nullable=True)
    recorded_at = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    data_source = Column(String(100), default="Open-Meteo Air Quality API", nullable=False)
    data_type = Column(String(50), default="model_estimate", nullable=False)

    def __repr__(self):
        return f"<AirQualityRecord id={self.id} location='{self.location}' aqi={self.aqi} system='{self.aqi_system}' type='{self.data_type}'>"
