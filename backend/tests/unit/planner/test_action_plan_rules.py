from app.services.planner.action_plan_rules import (
    generate_rule_based_action_plan,
    normalize_and_validate_action_ai_plan,
)


def test_action_plan_rules_coverage():
    # Bad inputs for validation
    assert normalize_and_validate_action_ai_plan("not a dict") is None
    assert normalize_and_validate_action_ai_plan({"items": []}) is None
    assert (
        normalize_and_validate_action_ai_plan({"items": [{"title": "", "description": ""}], "summary": "test"}) is None
    )

    # Valid plan with unknown enums
    raw = {
        "summary": "",
        "overall_status": "unknown_status",
        "items": [
            {"title": "Item 1", "description": "desc 1", "time_slot": "morning", "priority": "high"},
            {"title": "Item 2", "description": "desc 2", "time_slot": "afternoon", "priority": "medium"},
            {"title": "Item 3", "description": "desc 3", "time_slot": "evening", "priority": "low"},
        ],
    }
    norm = normalize_and_validate_action_ai_plan(raw)
    assert norm is not None
    assert norm["overall_status"] == "moderate"
    assert norm["summary"] == "Personalized clean air daily plan."

    # Rule-based action plan for various AQI brackets
    for aqi_val, expected_status in [
        (35, "good"),
        (85, "moderate"),
        (125, "sensitive"),
        (175, "unhealthy"),
        (250, "hazardous"),
    ]:
        ctx = {
            "environmental": {"aqi": aqi_val, "pm25": aqi_val / 2.0, "location": "Delhi"},
            "lifestyle": {"transportation_method": "Car", "has_air_purifier": True},
            "household": {"has_vulnerable_members": True},
        }
        res = generate_rule_based_action_plan(ctx)
        assert res["overall_status"] == expected_status
