import logging
import time
from abc import ABC, abstractmethod
from collections import defaultdict

from fastapi import HTTPException, Request, status

from .config import settings
from .security import decode_access_token

logger = logging.getLogger("pavitraair.security")


class BaseRateLimiter(ABC):
    @abstractmethod
    def check(self, key: str, limit_type: str = "Request") -> None:
        pass

    @abstractmethod
    def reset(self) -> None:
        pass


class InMemoryRateLimiter(BaseRateLimiter):
    """
    Bounded sliding-window in-memory rate limiter with periodic stale key eviction.
    Tracks timestamps per client key (user ID, client IP, or email).
    Guarantees finite memory usage via MAX_TRACKED_KEYS capacity bounds.
    """

    MAX_TRACKED_KEYS: int = 10_000

    def __init__(self, requests_per_minute: int | None = None):
        self.requests_per_minute = requests_per_minute or settings.AI_RATE_LIMIT_PER_MINUTE
        self.history: dict[str, list[float]] = defaultdict(list)
        self._last_eviction: float = time.time()

    def check(self, key: str, limit_type: str = "Request") -> None:
        now = time.time()
        window_start = now - 60.0

        # Periodic cleanup: evict stale keys every 60 seconds or when capacity threshold reached
        if (now - self._last_eviction > 60.0) or len(self.history) > self.MAX_TRACKED_KEYS:
            self._evict_stale_keys(window_start)
            self._last_eviction = now

        # Purge timestamps older than 60 seconds for current key
        timestamps = [t for t in self.history[key] if t > window_start]
        self.history[key] = timestamps

        if len(timestamps) >= self.requests_per_minute:
            logger.warning(
                f"{limit_type} rate limit exceeded for key: {key[:24]}... "
                f"({len(timestamps)}/{self.requests_per_minute} req/min). Retry-After: 60s"
            )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded ({self.requests_per_minute} requests/minute). Please wait before trying again.",
                headers={"Retry-After": "60"},
            )

        self.history[key].append(now)

    def _evict_stale_keys(self, window_start: float) -> None:
        """Evicts keys with no timestamps in the active sliding window to prevent unbounded memory growth."""
        keys_to_delete = [
            k for k, timestamps in self.history.items() if not timestamps or timestamps[-1] <= window_start
        ]
        for k in keys_to_delete:
            del self.history[k]

        # If still over capacity after stale key purge, drop oldest keys
        if len(self.history) > self.MAX_TRACKED_KEYS:
            overflow = len(self.history) - self.MAX_TRACKED_KEYS
            for _ in range(overflow):
                try:
                    self.history.pop(next(iter(self.history)))
                except (KeyError, StopIteration):
                    break

    def reset(self) -> None:
        """Clears rate limit state (useful in test suites)."""
        self.history.clear()


class RedisRateLimiter(BaseRateLimiter):
    """
    Redis-backed sliding window rate limiter using Redis sorted sets (ZADD/ZREMRANGEBYSCORE).
    Activated when settings.REDIS_URL is configured.
    """

    def __init__(self, redis_url: str, requests_per_minute: int | None = None):
        self.redis_url = redis_url
        self.requests_per_minute = requests_per_minute or settings.AI_RATE_LIMIT_PER_MINUTE
        self._redis = None

    def _get_client(self):
        if self._redis is None:
            try:
                import redis

                self._redis = redis.from_url(self.redis_url, decode_responses=True)
            except Exception as e:
                logger.warning(f"Could not connect to Redis at {self.redis_url}: {e}")
                raise e
        return self._redis

    def check(self, key: str, limit_type: str = "Request") -> None:
        try:
            r = self._get_client()
            now = time.time()
            window_start = now - 60.0
            redis_key = f"rate_limit:{key}"
            pipe = r.pipeline()
            pipe.zremrangebyscore(redis_key, 0, window_start)
            pipe.zcard(redis_key)
            pipe.zadd(redis_key, {str(now): now})
            pipe.expire(redis_key, 65)
            results = pipe.execute()
            current_count = results[1]
            if current_count >= self.requests_per_minute:
                logger.warning(
                    f"{limit_type} Redis rate limit exceeded for key: {key[:24]}... "
                    f"({current_count}/{self.requests_per_minute} req/min). Retry-After: 60s"
                )
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Rate limit exceeded ({self.requests_per_minute} requests/minute). Please wait before trying again.",
                    headers={"Retry-After": "60"},
                )
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Redis rate limiter encountered error ({e}); failing open safely.")

    def reset(self) -> None:
        try:
            r = self._get_client()
            keys = r.keys("rate_limit:*")
            if keys:
                r.delete(*keys)
        except Exception:
            pass


def create_rate_limiter(requests_per_minute: int) -> BaseRateLimiter:
    if settings.REDIS_URL:
        try:
            limiter = RedisRateLimiter(redis_url=settings.REDIS_URL, requests_per_minute=requests_per_minute)
            limiter._get_client().ping()
            logger.info(f"Initialized Redis rate limiter for {requests_per_minute} req/min.")
            return limiter
        except Exception as e:
            logger.warning(f"Could not connect to Redis rate limiter ({e}); using InMemoryRateLimiter fallback.")
    return InMemoryRateLimiter(requests_per_minute=requests_per_minute)


# Global limiter instances
ai_rate_limiter: BaseRateLimiter = create_rate_limiter(requests_per_minute=settings.AI_RATE_LIMIT_PER_MINUTE)
auth_rate_limiter: BaseRateLimiter = create_rate_limiter(requests_per_minute=settings.AUTH_RATE_LIMIT_PER_MINUTE)
telemetry_rate_limiter: BaseRateLimiter = create_rate_limiter(
    requests_per_minute=settings.TELEMETRY_RATE_LIMIT_PER_MINUTE
)


def rate_limit_ai_endpoints(request: Request) -> None:
    """
    FastAPI dependency enforcing rate limits on AI generation routes.
    Keys on authenticated user ID (extracted from JWT bearer token or cookie) or client IP.
    """
    auth_header = request.headers.get("authorization", "")
    key: str | None = None

    if auth_header and auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        payload = decode_access_token(token)
        if payload and payload.get("sub"):
            key = f"user:{payload['sub']}"

    if not key:
        cookie_token = request.cookies.get(settings.ACCESS_COOKIE_NAME)
        if cookie_token:
            payload = decode_access_token(cookie_token)
            if payload and payload.get("sub"):
                key = f"user:{payload['sub']}"

    if not key:
        if request.client and request.client.host:
            key = f"ip:{request.client.host}"
        else:
            key = "ip:anonymous"

    ai_rate_limiter.check(key, limit_type="AI endpoint")


def rate_limit_auth_register(request: Request) -> None:
    """Rate limit registration attempts per client IP."""
    ip = request.client.host if request.client else "anonymous_client"
    auth_rate_limiter.check(f"auth_reg_ip:{ip}", limit_type="Registration")


def check_auth_login_rate_limits(request: Request, email: str) -> None:
    """Rate limit login attempts per client IP and per target email."""
    ip = request.client.host if request.client else "anonymous_client"
    norm_email = email.lower().strip()
    auth_rate_limiter.check(f"auth_login_ip:{ip}", limit_type="Login IP")
    auth_rate_limiter.check(f"auth_login_email:{norm_email}", limit_type="Login Email")


def rate_limit_telemetry(request: Request) -> None:
    """Rate limit open telemetry requests per client IP."""
    ip = request.client.host if request.client else "anonymous_client"
    telemetry_rate_limiter.check(f"telemetry_ip:{ip}", limit_type="Telemetry proxy")
