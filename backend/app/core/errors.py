import logging

from .config import settings

logger = logging.getLogger("pavitraair.errors")


def format_error_detail(generic_message: str, exc: Exception | None = None) -> str:
    """
    Format client-facing HTTP exception details.
    Only includes raw internal exception text when settings.DEBUG is True to prevent
    internal implementation leakage in production environments.
    """
    if settings.DEBUG and exc is not None:
        return f"{generic_message}: {str(exc)}"
    return generic_message
