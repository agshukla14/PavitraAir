import time
import logging
from collections import defaultdict
from typing import Dict, List
from fastapi import Request, HTTPException, status

logger = logging.getLogger("pavitraair.security")


class InMemoryRateLimiter:
    """
    Sliding-window in-memory rate limiter for compute-heavy and AI generation endpoints.
    Tracks timestamps per client key (user ID, token, or client IP).
    """

    def __init__(self, requests_per_minute: int = 60):
        self.requests_per_minute = requests_per_minute
        self.history: Dict[str, List[float]] = defaultdict(list)

    def check(self, key: str) -> None:
        now = time.time()
        window_start = now - 60.0

        # Purge timestamps older than 60 seconds
        self.history[key] = [t for t in self.history[key] if t > window_start]

        if len(self.history[key]) >= self.requests_per_minute:
            logger.warning(f"Rate limit exceeded for client key: {key[:16]}... ({len(self.history[key])} req/min)")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded ({self.requests_per_minute} requests/minute). Please wait a moment before sending more AI requests.",
                headers={"Retry-After": "60"},
            )

        self.history[key].append(now)

    def reset(self) -> None:
        """Clears rate limit state (useful in test suites)."""
        self.history.clear()


# Global limiter for AI endpoints (60 req/min)
ai_rate_limiter = InMemoryRateLimiter(requests_per_minute=60)


def rate_limit_ai_endpoints(request: Request) -> None:
    """
    FastAPI dependency enforcing rate limits on AI generation routes.
    Keys on Authorization header or remote client host IP.
    """
    auth_header = request.headers.get("authorization", "")
    if auth_header:
        key = auth_header
    elif request.client and request.client.host:
        key = request.client.host
    else:
        key = "anonymous_client"

    ai_rate_limiter.check(key)
