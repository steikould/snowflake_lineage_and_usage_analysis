"""Local caching layer for Snowflake metadata with database extension support.

Implements in-memory cache with TTL and abstract interface for persistent
storage backends (easily extensible to SQLite, PostgreSQL, etc.).
"""

import json
import logging
import time
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)


class CacheStore(ABC):
    """Abstract interface for cache backends."""

    @abstractmethod
    def get(self, key: str) -> Optional[Dict[str, Any]]:
        """Retrieve cached value.

        Args:
            key: Cache key

        Returns:
            Cached data dict or None if not found/expired
        """
        pass

    @abstractmethod
    def set(self, key: str, value: Dict[str, Any], ttl_seconds: int) -> None:
        """Store value with TTL.

        Args:
            key: Cache key
            value: Data to cache
            ttl_seconds: Time-to-live in seconds
        """
        pass

    @abstractmethod
    def delete(self, key: str) -> None:
        """Remove cached entry.

        Args:
            key: Cache key to remove
        """
        pass

    @abstractmethod
    def clear(self) -> None:
        """Clear all cache entries."""
        pass


class MemoryCacheStore(CacheStore):
    """In-memory cache implementation."""

    def __init__(self):
        """Initialize empty in-memory cache."""
        self._cache: Dict[str, Dict[str, Any]] = {}

    def get(self, key: str) -> Optional[Dict[str, Any]]:
        """Retrieve cached value if not expired.

        Args:
            key: Cache key

        Returns:
            Cached data dict or None if expired/missing
        """
        if key not in self._cache:
            return None

        entry = self._cache[key]
        if entry["expires_at"] < time.time():
            logger.debug(f"Cache expired for key: {key}")
            del self._cache[key]
            return None

        logger.debug(f"Cache hit for key: {key}")
        return entry["data"]

    def set(self, key: str, value: Dict[str, Any], ttl_seconds: int) -> None:
        """Store value with TTL.

        Args:
            key: Cache key
            value: Data to cache
            ttl_seconds: Time-to-live in seconds
        """
        expires_at = time.time() + ttl_seconds
        self._cache[key] = {"data": value, "expires_at": expires_at}
        logger.debug(f"Cached key: {key} (TTL: {ttl_seconds}s)")

    def delete(self, key: str) -> None:
        """Remove cached entry.

        Args:
            key: Cache key to remove
        """
        if key in self._cache:
            del self._cache[key]
            logger.debug(f"Cache entry deleted: {key}")

    def clear(self) -> None:
        """Clear all cache entries."""
        self._cache.clear()
        logger.info("Cache cleared")


class CacheLayer:
    """Caching layer with automatic fallback to API queries.

    Provides unified interface for cache-first data retrieval with
    configurable TTL and backend storage.
    """

    def __init__(
        self, store: Optional[CacheStore] = None, default_ttl_seconds: int = 3600
    ):
        """Initialize cache layer.

        Args:
            store: CacheStore backend (defaults to MemoryCacheStore)
            default_ttl_seconds: Default TTL for all cache entries (1 hour)
        """
        self.store = store or MemoryCacheStore()
        self.default_ttl_seconds = default_ttl_seconds

    def get_or_fetch(
        self,
        key: str,
        fetch_fn: callable,
        ttl_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Retrieve from cache or fetch from API if not cached.

        Args:
            key: Cache key
            fetch_fn: Callable that returns data dict (called if cache miss)
            ttl_seconds: Override default TTL for this entry

        Returns:
            Cached or fetched data dict
        """
        ttl = ttl_seconds or self.default_ttl_seconds

        # Try cache first
        cached = self.store.get(key)
        if cached is not None:
            return cached

        # Cache miss - fetch from source
        logger.info(f"Cache miss for key: {key}, fetching from source...")
        data = fetch_fn()

        # Store in cache
        self.store.set(key, data, ttl)

        return data

    def invalidate(self, key: str) -> None:
        """Manually invalidate cache entry.

        Args:
            key: Cache key to invalidate
        """
        self.store.delete(key)
        logger.info(f"Cache invalidated: {key}")

    def clear_all(self) -> None:
        """Clear entire cache."""
        self.store.clear()
