import time
from collections import OrderedDict
from typing import Any


class BoundedTTLCache:
    """
    In-memory bounded cache with time-to-live (TTL) expiration and LRU pruning.
    Prevents unbounded memory growth in long-running API servers.
    Fully implements dict-like indexing for backward compatibility.
    """

    def __init__(self, max_entries: int = 1000, ttl_seconds: int = 300):
        self.max_entries = max_entries
        self.ttl_seconds = ttl_seconds
        self._cache: OrderedDict[str, tuple[float, Any]] = OrderedDict()

    def get(self, key: str, default: Any | None = None) -> Any | None:
        """Retrieves item if present and not expired; moves key to end (MRU)."""
        if key not in self._cache:
            return default
        timestamp, value = self._cache[key]
        if time.time() - timestamp > self.ttl_seconds:
            del self._cache[key]
            return default
        self._cache.move_to_end(key)
        return value

    def set(self, key: str, value: Any) -> None:
        """Stores item, evicting the oldest item (LRU) if capacity is exceeded."""
        now = time.time()
        if key in self._cache:
            del self._cache[key]
        elif len(self._cache) >= self.max_entries:
            self._cache.popitem(last=False)
        self._cache[key] = (now, value)

    def __getitem__(self, key: str) -> Any:
        val = self.get(key)
        if val is None:
            raise KeyError(key)
        return val

    def __setitem__(self, key: str, value: Any) -> None:
        self.set(key, value)

    def __contains__(self, key: str) -> bool:
        return self.get(key) is not None

    def clear(self) -> None:
        """Clears all stored entries."""
        self._cache.clear()

    def __len__(self) -> int:
        return len(self._cache)
