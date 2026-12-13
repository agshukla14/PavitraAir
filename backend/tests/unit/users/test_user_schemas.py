from app.schemas.user import LifestylePreferenceUpdate, OnboardingStep4


def test_user_schemas_list_parsing():
    # parse_list_or_json in LifestylePreferenceUpdate
    assert LifestylePreferenceUpdate.parse_list_or_json(None) == []
    assert LifestylePreferenceUpdate.parse_list_or_json("") == []
    assert LifestylePreferenceUpdate.parse_list_or_json("solar, cycling") == ["solar", "cycling"]
    assert LifestylePreferenceUpdate.parse_list_or_json('["ev", "metro"]') == ["ev", "metro"]
    assert LifestylePreferenceUpdate.parse_list_or_json("[bad json") == ["[bad json"]

    # clean_step4_lists in OnboardingStep4
    assert OnboardingStep4.clean_step4_lists(None) == []
    assert OnboardingStep4.clean_step4_lists("") == []
    assert OnboardingStep4.clean_step4_lists("clean air, renewable") == ["clean air", "renewable"]
    assert OnboardingStep4.clean_step4_lists('["health"]') == ["health"]
    assert OnboardingStep4.clean_step4_lists("[bad json") == ["[bad json"]
