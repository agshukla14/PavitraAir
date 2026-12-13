import logging

import httpx

logger = logging.getLogger("pavitraair.http")

_client: httpx.AsyncClient | None = None


def get_http_client() -> httpx.AsyncClient:
    """
    Returns the shared singleton httpx.AsyncClient instance with connection pooling.
    If uninitialized or closed, creates a resilient fallback client automatically.
    """
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(
            timeout=httpx.Timeout(10.0, connect=5.0),
            limits=httpx.Limits(max_connections=100, max_keepalive_connections=20, keepalive_expiry=30.0),
            follow_redirects=True,
        )
    return _client


async def init_http_client() -> None:
    """Initializes the shared HTTP connection pool on application startup."""
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(
            timeout=httpx.Timeout(10.0, connect=5.0),
            limits=httpx.Limits(max_connections=100, max_keepalive_connections=20, keepalive_expiry=30.0),
            follow_redirects=True,
        )
        logger.info("Shared HTTP connection pool initialized successfully.")


async def close_http_client() -> None:
    """Gracefully closes all open HTTP keep-alive connections on shutdown."""
    global _client
    if _client is not None and not _client.is_closed:
        try:
            await _client.aclose()
        except Exception:
            pass
        finally:
            _client = None
        logger.info("Shared HTTP connection pool closed successfully.")
