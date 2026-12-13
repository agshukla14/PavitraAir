import json
from pathlib import Path
from unittest.mock import MagicMock, patch

from fastapi import Request

from app.i18n import load_catalog, resolve_language, translate, verify_language_script
from app.services.chat import generate_fallback_chat_reply
from app.services.indoor.indoor_rules import compute_rule_based_ventilation
from app.services.planner.action_plan_rules import generate_rule_based_action_plan
from app.services.recommendations.recommendation_rules import generate_rule_based_recommendations


def _flatten_keys(d: dict, prefix: str = "") -> set[str]:
    keys = set()
    for k, v in d.items():
        curr = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            keys.update(_flatten_keys(v, curr))
        else:
            keys.add(curr)
    return keys


def test_catalog_key_parity():
    """Verify en.json, hi.json, and gu.json catalogs have 100% key parity."""
    catalogs_dir = Path(__file__).resolve().parents[3] / "app" / "i18n" / "catalogs"
    with open(catalogs_dir / "en.json", encoding="utf-8") as f:
        en_cat = json.load(f)
    with open(catalogs_dir / "hi.json", encoding="utf-8") as f:
        hi_cat = json.load(f)
    with open(catalogs_dir / "gu.json", encoding="utf-8") as f:
        gu_cat = json.load(f)

    en_keys = _flatten_keys(en_cat)
    hi_keys = _flatten_keys(hi_cat)
    gu_keys = _flatten_keys(gu_cat)

    assert en_keys, "en.json should have translation keys"
    missing_in_hi = en_keys - hi_keys
    missing_in_gu = en_keys - gu_keys
    assert not missing_in_hi, f"Keys missing in hi.json: {missing_in_hi}"
    assert not missing_in_gu, f"Keys missing in gu.json: {missing_in_gu}"


def test_verify_language_script():
    """Verify script validation correctly detects Devanagari, Gujarati, and Latin."""
    hi_text = "आज दिल्ली में वायु गुणवत्ता बहुत खराब है।"
    gu_text = "આજે અમદાવાદમાં હવાની ગુણવત્તા મધ્યમ છે."
    en_text = "Air quality in Delhi is currently Unhealthy."

    # Hindi (Devanagari)
    assert verify_language_script(hi_text, "hi") is True
    assert verify_language_script(en_text, "hi") is False
    assert verify_language_script(gu_text, "hi") is False

    # Gujarati
    assert verify_language_script(gu_text, "gu") is True
    assert verify_language_script(en_text, "gu") is False
    assert verify_language_script(hi_text, "gu") is False

    # English
    assert verify_language_script(en_text, "en") is True
    assert verify_language_script(hi_text, "en") is False


def test_resolve_language_headers_and_profile():
    """Verify language resolution hierarchy (Accept-Language -> Profile -> default 'en')."""
    # 1. Header with hi
    req_hi = MagicMock(spec=Request)
    req_hi.headers = {"accept-language": "hi-IN,hi;q=0.9,en;q=0.8"}
    assert resolve_language(req_hi) == "hi"

    # 2. Header with gu
    req_gu = MagicMock(spec=Request)
    req_gu.headers = {"accept-language": "gu,en;q=0.5"}
    assert resolve_language(req_gu) == "gu"

    # 3. Header with en
    req_en = MagicMock(spec=Request)
    req_en.headers = {"accept-language": "en-US,en;q=0.9"}
    assert resolve_language(req_en) == "en"

    # 4. User profile preferred_language fallback
    user = MagicMock()
    user.profile = MagicMock(preferred_language="hi")
    assert resolve_language(None, current_user=user) == "hi"

    user.profile = MagicMock(preferred_language="gu")
    assert resolve_language(None, current_user=user) == "gu"

    # 5. Default fallback
    assert resolve_language(None, None) == "en"


def test_rule_engines_language_output():
    """Verify action plan, ventilation, and recommendations output native script for hi and gu."""
    context = {
        "environmental": {"aqi": 180, "pm25": 95.0, "location": "New Delhi"},
        "lifestyle": {"transportation_method": "Two-wheeler", "has_air_purifier": True},
        "household": {"children_count": 1, "elderly_count": 0, "has_vulnerable_members": True},
        "profile": {"city": "New Delhi"},
    }

    # Action plan in Hindi
    hi_plan = generate_rule_based_action_plan(context, lang="hi")
    assert verify_language_script(hi_plan["summary"], "hi") is True
    assert any(verify_language_script(item["title"], "hi") for item in hi_plan["items"])

    # Action plan in Gujarati
    gu_plan = generate_rule_based_action_plan(context, lang="gu")
    assert verify_language_script(gu_plan["summary"], "gu") is True
    assert any(verify_language_script(item["title"], "gu") for item in gu_plan["items"])

    # Indoor ventilation in Hindi
    v_status, v_sum, _ = compute_rule_based_ventilation(160, 80, "Delhi", lang="hi")
    assert verify_language_script(v_status, "hi") is True
    assert verify_language_script(v_sum, "hi") is True

    # Indoor ventilation in Gujarati
    v_status_gu, v_sum_gu, _ = compute_rule_based_ventilation(160, 80, "Ahmedabad", lang="gu")
    assert verify_language_script(v_status_gu, "gu") is True
    assert verify_language_script(v_sum_gu, "gu") is True

    # Recommendations in Hindi
    hi_recs = generate_rule_based_recommendations(context, lang="hi")
    assert verify_language_script(hi_recs.summary, "hi") is True
    assert any(verify_language_script(r.title, "hi") for r in hi_recs.recommendations)


def test_fallback_chat_reply_i18n():
    """Verify chat fallback engine guardrails render in native Hindi and Gujarati."""
    ctx = {
        "environmental": {"aqi": 150, "location": "Delhi"},
        "lifestyle": {},
        "household": {},
        "profile": {},
    }

    hi_emergency = generate_fallback_chat_reply("I have chest pain and shortness of breath", ctx, language="hi")
    assert verify_language_script(hi_emergency, "hi") is True
    assert "112" in hi_emergency

    gu_emergency = generate_fallback_chat_reply("I have chest pain and shortness of breath", ctx, language="gu")
    assert verify_language_script(gu_emergency, "gu") is True
    assert "112" in gu_emergency

    hi_rx = generate_fallback_chat_reply("What inhaler medicine should I prescribe?", ctx, language="hi")
    assert verify_language_script(hi_rx, "hi") is True

    gu_rx = generate_fallback_chat_reply("What inhaler medicine should I prescribe?", ctx, language="gu")
    assert verify_language_script(gu_rx, "gu") is True


def test_resolver_edge_cases():
    """Verify resolver functions handle invalid inputs, fallbacks, and format errors safely."""
    from app.i18n.resolver import get_nested_key

    # Unknown language load_catalog fallback
    cat = load_catalog("xx")
    assert "planner" in cat

    # get_nested_key edge cases
    assert get_nested_key({}, "a.b") is None
    assert get_nested_key({"a": 123}, "a.b") is None
    assert get_nested_key({"a": {"b": "c"}}, "a.b") == "c"

    # translate edge cases
    assert translate("nonexistent.key.xyz", "hi") == "nonexistent.key.xyz"
    assert translate("planner.summary.good", "invalid") != "planner.summary.good"

    # translate formatting error fallback
    with patch("app.i18n.resolver.load_catalog", return_value={"test": {"key": "{missing}"}}):
        assert translate("test.key", "en", bad_kwarg=1) == "{missing}"

    # non-string value in catalog
    with patch("app.i18n.resolver.load_catalog", return_value={"test": {"number": 123}}):
        assert translate("test.number", "en") == "123"

    # verify_language_script edge cases
    assert verify_language_script("12345 !@#$", "hi") is True
    assert verify_language_script("abc", "unsupported") is True

    # resolve_language edge cases
    req = MagicMock(spec=Request)
    req.headers = {"accept-language": "fr-FR"}
    assert resolve_language(req) == "en"

    user = MagicMock()
    user.profile = None
    assert resolve_language(None, user) == "en"

    user.profile = MagicMock(preferred_language="unsupported")
    assert resolve_language(None, user) == "en"
