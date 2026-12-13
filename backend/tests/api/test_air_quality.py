from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.utils.aqi import (
    calculate_cpcb_aqi,
    degrees_to_compass,
    generate_air_quality_insight,
    get_us_aqi_category,
    map_weather_code,
)

client = TestClient(app)


# -------------------------------------------------------------
# 1. AQI Utility & Interpretation Unit Tests
# -------------------------------------------------------------


def test_us_aqi_category_interpretation():
    assert get_us_aqi_category(25)["category"] == "Good"
    assert get_us_aqi_category(75)["category"] == "Moderate"
    assert get_us_aqi_category(125)["category"] == "Unhealthy for Sensitive Groups"
    assert get_us_aqi_category(175)["category"] == "Unhealthy"
    assert get_us_aqi_category(250)["category"] == "Very Unhealthy"
    assert get_us_aqi_category(350)["category"] == "Hazardous"
    assert get_us_aqi_category(None)["category"] == "Data Unavailable"


def test_degrees_to_compass():
    assert degrees_to_compass(0) == "N"
    assert degrees_to_compass(90) == "E"
    assert degrees_to_compass(180) == "S"
    assert degrees_to_compass(270) == "W"
    assert degrees_to_compass(315) == "NW"
    assert degrees_to_compass(None) == "N/A"


def test_map_weather_code():
    assert map_weather_code(0)["description"] == "Clear Sky"
    assert map_weather_code(45)["description"] == "Fog"
    assert map_weather_code(63)["description"] == "Moderate Rain"
    assert map_weather_code(95)["description"] == "Thunderstorm"
    assert map_weather_code(None)["description"] == "Unknown"


def test_air_quality_insight_generation():
    insight = generate_air_quality_insight(
        aqi=165,
        pm25=78.5,
        pm10=140.0,
        category="Unhealthy",
        wind_speed=4.5,
    )
    assert "Unhealthy" in insight
    assert "165" in insight
    assert "78.5" in insight
    assert "Surface winds are light" in insight


# -------------------------------------------------------------
# 2. Root and Health Endpoints
# -------------------------------------------------------------


def test_root_endpoint():
    from app.core.config import settings

    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["platform"] == "PavitraAir API"
    assert data["status"] == "operational"
    assert data["version"] == settings.VERSION
    assert app.version == settings.VERSION


def test_health_endpoint():
    from app.core.config import settings

    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ("healthy", "degraded")
    assert data["app_name"] == "PavitraAir API"
    assert data["version"] == settings.VERSION
    assert "database_connected" in data


# -------------------------------------------------------------
# 3. Location Search Tests
# -------------------------------------------------------------


def test_locations_default_endpoint():
    response = client.get("/api/locations/default")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert len(data["data"]) >= 10
    names = [c["name"] for c in data["data"]]
    assert "New Delhi" in names
    assert "Mumbai" in names
    assert "Bengaluru" in names


def test_locations_search_with_mock():
    mock_results = [
        {
            "name": "Delhi",
            "state": "Delhi",
            "country": "India",
            "country_code": "IN",
            "latitude": 28.65,
            "longitude": 77.23,
            "display_name": "Delhi, Delhi, India",
        }
    ]
    with patch("app.services.air.geocoding_service.GeocodingService.search", new_callable=AsyncMock) as mock_search:
        mock_search.return_value = mock_results
        response = client.get("/api/locations/search?query=Delhi")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["count"] == 1
        assert data["data"]["results"][0]["name"] == "Delhi"


# -------------------------------------------------------------
# 4. Air Quality Endpoints (Current, Forecast, History)
# -------------------------------------------------------------


def test_air_quality_current_endpoint():
    mock_aq = {
        "location": "New Delhi",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "aqi": 168,
        "aqi_system": "US AQI",
        "aqi_system_disclaimer": "Calculated according to US EPA AQI standards. Distinct from Indian CPCB National Air Quality Index.",
        "category": "Unhealthy",
        "category_meta": get_us_aqi_category(168),
        "pm25": 78.5,
        "pm10": 135.0,
        "co": 450.0,
        "no2": 42.0,
        "so2": 15.0,
        "ozone": 25.0,
        "temperature": 22.0,
        "apparent_temperature": 21.5,
        "humidity": 55.0,
        "wind_speed": 7.0,
        "wind_direction": 310.0,
        "wind_compass": "NW",
        "weather_description": "Clear Sky",
        "recorded_at": "2026-11-18T16:00:00Z",
        "insight": "Air quality is unhealthy.",
        "hourly_forecast": [],
        "is_demo": False,
        "data_source": "Open-Meteo Air Quality API (Copernicus / CAMS / NOAA)",
        "data_type": "atmospheric_model_estimate",
        "attribution": "Air quality and weather data by Open-Meteo.com (CC BY 4.0)",
    }

    with patch(
        "app.services.air.air_quality_service.AirQualityService.get_current_air_quality", new_callable=AsyncMock
    ) as mock_service:
        mock_service.return_value = mock_aq
        response = client.get("/api/air-quality/current?latitude=28.6139&longitude=77.2090&location=New%20Delhi")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["aqi"] == 168
        assert data["data"]["aqi_system"] == "US AQI"
        assert data["data"]["pm25"] == 78.5
        assert data["data"]["is_demo"] is False
        assert "Open-Meteo" in data["data"]["data_source"]


def test_air_quality_invalid_coordinates():
    response = client.get("/api/air-quality/forecast?latitude=195.0&longitude=77.0")
    assert response.status_code == 400
    assert "Invalid latitude" in response.json()["detail"]


def test_air_quality_forecast_endpoint():
    mock_forecast = {
        "latitude": 28.6139,
        "longitude": 77.2090,
        "forecast_days": 3,
        "hourly": [
            {
                "time": "2026-11-18T17:00",
                "us_aqi": 160,
                "category": "Unhealthy",
                "color": "#DC2626",
                "pm25": 72.0,
                "pm10": 120.0,
            }
        ],
        "aqi_system": "US AQI",
        "data_source": "Open-Meteo Air Quality API",
        "data_type": "atmospheric_forecast_model",
    }
    with patch(
        "app.services.air.air_quality_service.AirQualityService.get_air_quality_forecast", new_callable=AsyncMock
    ) as mock_fc:
        mock_fc.return_value = mock_forecast
        response = client.get("/api/air-quality/forecast?latitude=28.6139&longitude=77.2090&forecast_days=3")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert len(data["data"]["hourly"]) == 1
        assert data["data"]["hourly"][0]["us_aqi"] == 160


def test_air_quality_history_endpoint():
    mock_hist = {
        "latitude": 28.6139,
        "longitude": 77.2090,
        "past_days": 3,
        "hourly": [
            {
                "time": "2026-11-15T12:00",
                "us_aqi": 140,
                "category": "Unhealthy for Sensitive Groups",
                "color": "#EA580C",
                "pm25": 55.0,
                "pm10": 98.0,
            }
        ],
        "aqi_system": "US AQI",
        "data_source": "Open-Meteo Air Quality API",
        "data_type": "historical_reanalysis_model",
    }
    with patch(
        "app.services.air.air_quality_service.AirQualityService.get_air_quality_history", new_callable=AsyncMock
    ) as mock_hist_svc:
        mock_hist_svc.return_value = mock_hist
        response = client.get("/api/air-quality/history?latitude=28.6139&longitude=77.2090&past_days=3")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["data_type"] == "historical_reanalysis_model"


# -------------------------------------------------------------
# 5. Weather Endpoints (Current & Forecast)
# -------------------------------------------------------------


def test_weather_current_endpoint():
    mock_weather = {
        "latitude": 28.6139,
        "longitude": 77.2090,
        "temperature": 19.5,
        "apparent_temperature": 19.0,
        "humidity": 58.0,
        "wind_speed": 6.5,
        "wind_direction": 290.0,
        "wind_compass": "WNW",
        "weather_code": 0,
        "weather_description": "Clear Sky",
        "weather_icon": "sun",
        "recorded_at": "2026-11-18T16:00:00Z",
        "data_source": "Open-Meteo Weather Forecast API",
        "data_type": "atmospheric_forecast_model",
    }
    with patch("app.services.air.weather_service.WeatherService.get_current_weather", new_callable=AsyncMock) as mock_w:
        mock_w.return_value = mock_weather
        response = client.get("/api/weather/current?latitude=28.6139&longitude=77.2090")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["temperature"] == 19.5
        assert data["data"]["weather_description"] == "Clear Sky"


def test_weather_invalid_coordinates():
    response = client.get("/api/weather/current?latitude=-95.0&longitude=77.0")
    assert response.status_code == 400
    assert "Invalid latitude" in response.json()["detail"]


# -------------------------------------------------------------
# 6. External Service Outage / Failure Handling
# -------------------------------------------------------------


def test_external_provider_failure_handling():
    with patch(
        "app.services.air.air_quality_service.AirQualityService.get_current_air_quality", new_callable=AsyncMock
    ) as mock_service:
        mock_service.side_effect = RuntimeError("Open-Meteo API unreachable")
        response = client.get("/api/air-quality/current?latitude=28.6139&longitude=77.2090")
        assert response.status_code == 502
        assert "temporarily unreachable" in response.json()["detail"]


# -------------------------------------------------------------
# 7. CPCB AQI, Demo Mode, and Multilingual Support
# -------------------------------------------------------------


def test_cpcb_aqi_calculation():
    # Good category (0-30 µg/m³ PM2.5)
    res_good = calculate_cpcb_aqi(pm25=15.0, pm10=25.0)
    assert res_good["category"] == "Good"
    assert 0 <= res_good["cpcb_aqi"] <= 50

    # Satisfactory (31-60 µg/m³ PM2.5)
    res_sat = calculate_cpcb_aqi(pm25=45.0, pm10=70.0)
    assert res_sat["category"] == "Satisfactory"
    assert 51 <= res_sat["cpcb_aqi"] <= 100

    # Moderate (61-90 µg/m³ PM2.5)
    res_mod = calculate_cpcb_aqi(pm25=75.0, pm10=150.0)
    assert res_mod["category"] == "Moderate"
    assert 101 <= res_mod["cpcb_aqi"] <= 200

    # Severe (250+ µg/m³ PM2.5)
    res_sev = calculate_cpcb_aqi(pm25=300.0, pm10=450.0)
    assert res_sev["category"] == "Severe"
    assert res_sev["cpcb_aqi"] >= 401


def test_air_quality_current_smog_day_demo():
    response = client.get("/api/air-quality/current?latitude=28.6139&longitude=77.2090&demo=true")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    aq_data = data["data"]
    assert aq_data["is_demo"] is True
    assert aq_data["aqi"] == 385
    assert aq_data["category"] == "Hazardous"
    assert aq_data["cpcb_aqi"] is not None
    assert aq_data["cpcb_aqi"] >= 400
    assert "Smog Day" in data["message"] or "Smog Day" in aq_data["location"]
