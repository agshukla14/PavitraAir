from unittest.mock import MagicMock

from app.models.user import LifestylePreference, User
from app.schemas.impact import LogActionRequest
from app.services.impact.impact_engine import (
    ImpactEngine,
    parse_user_commute,
)


def test_impact_engine_parse_commute_and_factors():
    # None lifestyle
    m_none, d_none = parse_user_commute(None)
    assert m_none == "petrol_car"
    assert d_none == 7.5

    # Various modes & distances
    cases = [
        ("Diesel SUV", "> 20 km", "diesel_car", 25.0),
        ("Train Metro", "10-20 km", "metro_rail", 15.0),
        ("Public Transit Bus", "< 5 km", "diesel_bus", 3.5),
        ("Walk pedestrian", "5-10 km", "walking", 7.5),
        ("Bicycle cycling", "unknown", "cycling", 7.5),
        ("EV car electric", "5-10 km", "electric_vehicle", 7.5),
        ("Carpool share", "5-10 km", "carpool", 7.5),
    ]
    for mode_str, dist_str, exp_m, exp_d in cases:
        pref = LifestylePreference(transportation_method=mode_str, commute_distance=dist_str)
        m, d = parse_user_commute(pref)
        assert m == exp_m
        assert d == exp_d

    # Factors check
    engine = ImpactEngine()
    factors = engine.get_emission_factors()
    assert len(factors) >= 8

    # Unknown mode fallback in log_action
    u = User(id=1, email="test@pavitra.org")
    db_mock = MagicMock()
    db_mock.add.side_effect = lambda log: setattr(log, "id", 101)
    req = LogActionRequest(
        baseline_mode="unrecognized_car",
        switched_mode="unrecognized_transit",
        distance_km=10.0,
    )
    res = engine.log_action(u, db_mock, req)
    assert res.baseline_mode == "petrol_car"
    assert res.switched_mode == "metro_rail"
