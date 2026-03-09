"""Tests for metadata repository."""

from unittest.mock import MagicMock

import pytest

from src.metadata_repository import (
    DownstreamUser,
    MetadataRepository,
    UserUsageStats,
    ViewMetadata,
)
from src.snowflake_api import QueryResult


class TestViewMetadata:
    """Tests for ViewMetadata model."""

    def test_view_metadata_creation(self):
        """Test creating view metadata object."""
        view = ViewMetadata(
            catalog="DB",
            schema="PUBLIC",
            name="MY_VIEW",
            owner="ADMIN",
            definition="SELECT * FROM TABLE",
        )

        assert view.fully_qualified_name == "DB.PUBLIC.MY_VIEW"
        assert view.owner == "ADMIN"

    def test_view_metadata_to_dict(self):
        """Test converting view metadata to dict."""
        view = ViewMetadata(
            catalog="DB",
            schema="PUBLIC",
            name="MY_VIEW",
            owner="ADMIN",
            definition="SELECT * FROM TABLE",
            created="2026-01-01",
            last_altered="2026-02-01",
        )

        data = view.to_dict()

        assert data["fully_qualified_name"] == "DB.PUBLIC.MY_VIEW"
        assert data["created"] == "2026-01-01"


class TestUserUsageStats:
    """Tests for UserUsageStats model."""

    def test_usage_stats_creation(self):
        """Test creating usage stats object."""
        stats = UserUsageStats(
            user_name="user1",
            query_count=100,
            total_execution_time_ms=5000.0,
            tables_accessed=15,
        )

        assert stats.user_name == "user1"
        assert stats.query_count == 100


class TestDownstreamUser:
    """Tests for DownstreamUser model."""

    def test_downstream_user_creation(self):
        """Test creating downstream user object."""
        user = DownstreamUser(
            user_name="app_user",
            query_count=50,
            last_query_time="2026-03-08T10:00:00Z",
            first_query_time="2026-02-08T10:00:00Z",
        )

        assert user.user_name == "app_user"
        assert user.query_count == 50


class TestMetadataRepository:
    """Tests for metadata repository."""

    def setup_method(self):
        """Set up test fixtures."""
        self.mock_api = MagicMock()
        self.mock_cache = MagicMock()
        self.repo = MetadataRepository(api=self.mock_api, cache=self.mock_cache)

    def test_get_all_views(self):
        """Test retrieving all views."""
        # Mock API response
        query_result = QueryResult(
            rows=[
                {
                    "TABLE_CATALOG": "DB",
                    "TABLE_SCHEMA": "PUBLIC",
                    "TABLE_NAME": "VIEW1",
                    "TABLE_OWNER": "ADMIN",
                    "VIEW_DEFINITION": "SELECT * FROM T1",
                }
            ],
            row_count=1,
        )
        self.mock_api.query_views.return_value = query_result

        # Mock cache miss
        self.mock_cache.get_or_fetch.side_effect = lambda key, fetch_fn, _=None: fetch_fn()

        views = self.repo.get_all_views()

        assert len(views) == 1
        assert views[0].name == "VIEW1"

    def test_get_downstream_users(self):
        """Test retrieving downstream users."""
        query_result = QueryResult(
            rows=[
                {
                    "USER_NAME": "user1",
                    "query_count": 50,
                    "last_query_time": "2026-03-08T10:00:00Z",
                    "first_query_time": "2026-02-08T10:00:00Z",
                }
            ],
            row_count=1,
        )
        self.mock_api.query_downstream_users.return_value = query_result
        self.mock_cache.get_or_fetch.side_effect = lambda key, fetch_fn, _=None: fetch_fn()

        result = self.repo.get_downstream_users("DB", "PUBLIC", "TABLE1")

        assert result["user_count"] == 1
        assert result["users"][0]["user_name"] == "user1"
