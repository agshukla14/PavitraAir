from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.services.air.location_resolver import LocationResolver


@pytest.mark.anyio
async def test_location_resolver_coverage():
    # Comparison candidate geocode failure
    with patch.object(LocationResolver, "_geocode_candidate", new=AsyncMock(side_effect=[None, MagicMock()])):
        res = await LocationResolver.resolve("compare Mumbai and Delhi", None, None)
        assert res.mode == "unresolved"
        assert "could not locate" in res.error_message

    with patch.object(LocationResolver, "_geocode_candidate", new=AsyncMock(side_effect=[MagicMock(), None])):
        res2 = await LocationResolver.resolve("compare Mumbai and Delhi", None, None)
        assert res2.mode == "unresolved"

    # History scan empty and with empty turns
    assert await LocationResolver._find_established_city_in_history([]) is None
    assert await LocationResolver._find_established_city_in_history([{"role": "user", "content": ""}]) is None

    # Profile build with None
    assert LocationResolver._build_from_profile(None) is None

    # Geocoding exception handling
    with patch(
        "app.services.air.geocoding_service.GeocodingService.search", new=AsyncMock(side_effect=Exception("API down"))
    ):
        cand_loc = await LocationResolver._geocode_candidate("NonexistentUnknownXYZ123")
        assert cand_loc is None
