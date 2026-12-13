from app.services.recommendations.recommendation_rules import generate_rule_based_recommendations


def test_recommendation_rules_coverage():
    # Enclosed vehicle transit with AQI > 100
    ctx_car_high = {
        "environmental": {"aqi": 140, "pm25": 60.0, "location": "Noida"},
        "lifestyle": {
            "transportation_method": "Car",
            "commute_time": "Morning rush",
            "work_environment": "Outdoor",
            "occupation": "Student",
        },
        "household": {"has_vulnerable_members": True, "children_count": 1, "elderly_count": 1},
        "profile": {},
    }
    recs1 = generate_rule_based_recommendations(ctx_car_high)
    rec_ids1 = [r.id for r in recs1.recommendations]
    assert "rec_commute_cabin_air" in rec_ids1
    assert "rec_outdoor_work_protection" in rec_ids1
    assert "children or elderly" in recs1.summary

    # Enclosed transit with AQI <= 50 (Good) and Purifier equipped
    ctx_clean = {
        "environmental": {"aqi": 40, "pm25": 10.0, "location": "Noida"},
        "lifestyle": {
            "transportation_method": "Car",
            "commute_time": "Morning",
            "has_purifier": True,
            "work_environment": "Outdoor",
            "occupation": "Student",
        },
        "household": {"has_vulnerable_members": False},
        "profile": {},
    }
    recs2 = generate_rule_based_recommendations(ctx_clean)
    rec_ids2 = [r.id for r in recs2.recommendations]
    assert "rec_commute_low_emission" in rec_ids2
    assert "rec_indoor_purifier_maintenance" in rec_ids2
    assert "rec_outdoor_safe_window" in rec_ids2
    assert "favorable" in recs2.summary.lower()
