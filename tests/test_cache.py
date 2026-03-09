"""Tests for cache layer."""

import time

import pytest

from src.cache import CacheLayer, MemoryCacheStore


class TestMemoryCacheStore:
    """Tests for in-memory cache implementation."""

    def test_store_and_retrieve(self):
        """Test storing and retrieving cached data."""
        store = MemoryCacheStore()
        data = {"key": "value", "count": 42}

        store.set("test_key", data, ttl_seconds=3600)
        retrieved = store.get("test_key")

        assert retrieved == data

    def test_cache_expiration(self):
        """Test that cached data expires after TTL."""
        store = MemoryCacheStore()
        data = {"key": "value"}

        store.set("exp_key", data, ttl_seconds=1)
        time.sleep(1.1)

        assert store.get("exp_key") is None

    def test_delete_key(self):
        """Test deleting a cache entry."""
        store = MemoryCacheStore()
        data = {"key": "value"}

        store.set("del_key", data, ttl_seconds=3600)
        store.delete("del_key")

        assert store.get("del_key") is None

    def test_clear_all(self):
        """Test clearing entire cache."""
        store = MemoryCacheStore()

        store.set("key1", {"a": 1}, ttl_seconds=3600)
        store.set("key2", {"b": 2}, ttl_seconds=3600)

        store.clear()

        assert store.get("key1") is None
        assert store.get("key2") is None


class TestCacheLayer:
    """Tests for cache layer with fetch fallback."""

    def test_cache_hit(self):
        """Test cache hit returns cached data."""
        cache = CacheLayer()
        data = {"result": "cached"}

        # Pre-populate cache
        cache.store.set("hit_key", data, ttl_seconds=3600)

        fetch_called = False

        def fetch_fn():
            nonlocal fetch_called
            fetch_called = True
            return {"result": "fetched"}

        result = cache.get_or_fetch("hit_key", fetch_fn)

        assert result == data
        assert not fetch_called

    def test_cache_miss_fetch(self):
        """Test cache miss triggers fetch function."""
        cache = CacheLayer()
        fetched_data = {"result": "fetched"}

        def fetch_fn():
            return fetched_data

        result = cache.get_or_fetch("miss_key", fetch_fn)

        assert result == fetched_data
        assert cache.store.get("miss_key") == fetched_data

    def test_cache_invalidation(self):
        """Test manual cache invalidation."""
        cache = CacheLayer()
        data = {"result": "cached"}

        cache.store.set("inv_key", data, ttl_seconds=3600)
        cache.invalidate("inv_key")

        assert cache.store.get("inv_key") is None

    def test_custom_ttl(self):
        """Test custom TTL override."""
        cache = CacheLayer(default_ttl_seconds=3600)

        def fetch_fn():
            return {"result": "short_ttl"}

        cache.get_or_fetch("short_key", fetch_fn, ttl_seconds=1)
        time.sleep(1.1)

        assert cache.store.get("short_key") is None
