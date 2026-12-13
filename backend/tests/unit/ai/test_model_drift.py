"""Test model drift, documentation alignment, and security consistency.

Verifies that model names in code, config, and documentation are strictly aligned with
the official Google Gemini API (gemini-3.6-flash) and that obsolete localStorage
token storage or stale repository URLs do not drift into documentation.
"""

from pathlib import Path

from app.core.config import settings
from app.services.ai.gemini_provider import GeminiProvider

curr = Path(__file__).resolve()
REPO_ROOT = [p for p in curr.parents if (p / "README.md").exists() and (p / "backend").exists()][0]


def test_gemini_model_config_matches_docs():
    """Verify primary Gemini model name across config and docs."""
    assert settings.GEMINI_MODEL == "gemini-3.6-flash"

    # Check backend/.env.example
    env_example = (REPO_ROOT / "backend" / ".env.example").read_text(encoding="utf-8")
    assert 'GEMINI_MODEL="gemini-3.6-flash"' in env_example

    # Check docs/ARCHITECTURE.md
    arch_doc = (REPO_ROOT / "docs" / "ARCHITECTURE.md").read_text(encoding="utf-8")
    assert "gemini-3.6-flash" in arch_doc

    # Check README.md
    readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
    assert "gemini-3.6-flash" in readme


def test_supported_models_has_no_duplicates():
    """Verify SUPPORTED_MODELS list has unique, valid Google Gemini models."""
    models = GeminiProvider.SUPPORTED_MODELS
    assert len(models) == len(set(models)), "SUPPORTED_MODELS contains duplicates"
    assert "gemini-3.6-flash" in models
    # All models must start with 'gemini-'
    for model in models:
        assert model.startswith("gemini-"), f"Invalid model identifier: {model}"


def test_readme_repository_url_correct():
    """Verify git clone URL in README.md matches official repository."""
    readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
    assert "https://github.com/agshukla14/PavitraAir.git" in readme
    assert "ayush-g04" not in readme


def test_no_localstorage_jwt_in_docs():
    """Verify documentation reflects in-memory token architecture, not localStorage."""
    readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
    # Verify no claim that client tokens are stored in localStorage
    assert "Client authentication tokens are stored in browser `localStorage`" not in readme
    assert "Zero LocalStorage Persistence" in readme
    assert "HttpOnly Refresh Cookie" in readme
