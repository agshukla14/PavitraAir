from app.services.indoor.indoor_rules import (
    compute_rule_based_ventilation,
    generate_rule_based_indoor_guidance,
    get_ventilation_rank,
    normalize_and_validate_indoor_ai_plan,
)


def test_indoor_rules_ventilation_ranks():
    assert get_ventilation_rank(None) == 3
    assert get_ventilation_rank("recirculation mode active") == 4
    assert get_ventilation_rank("sealed shut") == 3
    assert get_ventilation_rank("controlled opening") == 2
    assert get_ventilation_rank("open windows for cross breeze") == 1
    assert get_ventilation_rank("completely unknown status") == 3


def test_indoor_rules_compute_ventilation():
    v1, s1, o1 = compute_rule_based_ventilation(30.0, 8.0, "Pune")
    assert "Cross-Ventilation" in v1
    assert o1 == "good"

    v2, s2, o2 = compute_rule_based_ventilation(75.0, 22.0, "Pune")
    assert "Controlled Midday" in v2
    assert o2 == "moderate"

    v3, s3, o3 = compute_rule_based_ventilation(120.0, 45.0, "Pune")
    assert "Keep Sealed" in v3
    assert o3 == "sensitive"

    v4, s4, o4 = compute_rule_based_ventilation(180.0, 80.0, "Pune")
    assert "Recirculation" in v4
    assert o4 == "unhealthy"


def test_indoor_rules_sanitize_plan():
    # Not a dict
    res, override = normalize_and_validate_indoor_ai_plan("invalid", {})
    assert res is None and not override

    # Missing items
    res, override = normalize_and_validate_indoor_ai_plan({"items": []}, {})
    assert res is None and not override

    # Non-dict items or missing title
    raw = {
        "items": [
            "not a dict",
            {"title": "", "description": "desc"},
            {"title": "Valid 1", "description": "desc 1", "zone": "kitchen", "priority": "high"},
            {"title": "Valid 2", "description": "desc 2", "zone": "unknown", "priority": "unknown"},
            {"title": "Valid 3", "description": "desc 3"},
        ],
        "ventilation_status": "Brief Cross-Ventilation Window",  # Rank 1 while AQI is 200 (Rank 4)
        "overall_status": "invalid_status",
    }
    context = {"environmental": {"aqi": 200, "pm25": 120.0}}
    res, override = normalize_and_validate_indoor_ai_plan(raw, context)
    assert res is not None
    assert override is True  # Override applied because AI status was too permissive
    assert len(res["items"]) == 3
    assert res["overall_status"] == "unhealthy"


def test_indoor_rules_guidance_demographics():
    # Test both children and elderly
    ctx_both = {
        "environmental": {"aqi": 40, "pm25": 10.0, "location": "Testville"},
        "lifestyle": {"has_air_purifier": True},
        "household": {"children_count": 2, "elderly_count": 1, "has_vulnerable_members": True},
    }
    g1 = generate_rule_based_indoor_guidance(ctx_both)
    assert "play mats for your 2 children" in str(g1["items"])
    assert "Vacuum or rinse pre-filter" in g1["purifier_strategy_summary"]

    # Test elderly only and AQI 80
    ctx_elderly = {
        "environmental": {"aqi": 80, "pm25": 25.0, "location": "Testville"},
        "lifestyle": {"has_air_purifier": True},
        "household": {"children_count": 0, "elderly_count": 2, "has_vulnerable_members": True},
    }
    g2 = generate_rule_based_indoor_guidance(ctx_elderly)
    assert "senior household members" in str(g2["items"])
    assert "1–2 feet away from walls" in g2["purifier_strategy_summary"]
