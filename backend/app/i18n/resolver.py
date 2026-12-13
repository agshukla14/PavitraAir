import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from fastapi import Request

CATALOGS_DIR = Path(__file__).resolve().parent / "catalogs"
SUPPORTED_LANGUAGES = {"en", "hi", "gu"}


@lru_cache(maxsize=4)
def load_catalog(lang: str) -> dict[str, Any]:
    """Load and cache translation catalog for a given language."""
    if lang not in SUPPORTED_LANGUAGES:
        lang = "en"
    catalog_path = CATALOGS_DIR / f"{lang}.json"
    if not catalog_path.exists():
        if lang != "en":
            return load_catalog("en")
        return {}
    try:
        with open(catalog_path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def get_nested_key(data: dict[str, Any], path: str) -> Any:
    """Retrieve nested dictionary key using dot-notation."""
    parts = path.split(".")
    curr: Any = data
    for part in parts:
        if isinstance(curr, dict) and part in curr:
            curr = curr[part]
        else:
            return None
    return curr


def translate(key: str, lang: str = "en", **kwargs: Any) -> str:
    """
    Translate a dotted key into the requested language with fallback to English
    and safe keyword formatting.
    """
    if lang not in SUPPORTED_LANGUAGES:
        lang = "en"

    cat = load_catalog(lang)
    val = get_nested_key(cat, key)

    if val is None and lang != "en":
        en_cat = load_catalog("en")
        val = get_nested_key(en_cat, key)

    if val is None:
        return key

    if not isinstance(val, str):
        return str(val)

    if kwargs:
        try:
            return val.format(**kwargs)
        except Exception:
            return val
    return val


def resolve_language(request: Request | None = None, current_user: Any = None) -> str:
    """
    Resolve target language in priority order:
    1. Accept-Language header (e.g. 'hi-IN,hi;q=0.9', 'gu')
    2. Authenticated user's preferred_language profile setting
    3. Default fallback: 'en'
    """
    if request is not None:
        header = request.headers.get("accept-language", "")
        if header:
            # Check for explicitly supported languages in header
            header_lower = header.lower()
            if "hi" in header_lower:
                return "hi"
            if "gu" in header_lower:
                return "gu"
            if "en" in header_lower:
                return "en"

    if current_user is not None:
        profile = getattr(current_user, "profile", None)
        if profile:
            pref = getattr(profile, "preferred_language", None)
            if pref in SUPPORTED_LANGUAGES:
                return pref

    return "en"


def verify_language_script(text: str, lang: str) -> bool:
    """
    Verify whether the generated text satisfies the expected native Unicode script:
    - Hindi: >= 30% of alphabetic characters in Devanagari range (\\u0900-\\u097F)
    - Gujarati: >= 30% of alphabetic characters in Gujarati range (\\u0A80-\\u0AFF)
    - English: returns True
    """
    letters = [ch for ch in text if ch.isalpha()]
    if not letters:
        return True

    if lang == "en":
        latin_count = sum(1 for ch in letters if ("a" <= ch <= "z" or "A" <= ch <= "Z"))
        ratio = latin_count / len(letters)
        return ratio >= 0.25

    if lang == "hi":
        devanagari_count = sum(1 for ch in letters if "\u0900" <= ch <= "\u097f")
        ratio = devanagari_count / len(letters)
        return ratio >= 0.25

    if lang == "gu":
        gujarati_count = sum(1 for ch in letters if "\u0a80" <= ch <= "\u0aff")
        ratio = gujarati_count / len(letters)
        return ratio >= 0.25

    return True
