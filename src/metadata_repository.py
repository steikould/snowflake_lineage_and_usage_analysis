"""Repository for Snowflake metadata with caching and transformation.

Combines SnowflakeAPI and CacheLayer to provide clean interface for
metadata retrieval with automatic caching and data transformation.
"""

import logging
from typing import Any, Dict, List, Optional

from snowflake_api import QueryResult, SnowflakeAPI
from cache import CacheLayer

logger = logging.getLogger(__name__)


class ViewMetadata:
    """Structured metadata for a Snowflake view."""

    def __init__(
        self,
        catalog: str,
        schema: str,
        name: str,
        owner: str,
        definition: str,
        created: Optional[str] = None,
        last_altered: Optional[str] = None,
    ):
        """Initialize view metadata.

        Args:
            catalog: Database/catalog name
            schema: Schema name
            name: View name
            owner: View owner
            definition: View's SQL definition
            created: Creation timestamp
            last_altered: Last alteration timestamp
        """
        self.catalog = catalog
        self.schema = schema
        self.name = name
        self.owner = owner
        self.definition = definition
        self.created = created
        self.last_altered = last_altered
        self.fully_qualified_name = f"{catalog}.{schema}.{name}"

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for serialization."""
        return {
            "catalog": self.catalog,
            "schema": self.schema,
            "name": self.name,
            "owner": self.owner,
            "definition": self.definition,
            "fully_qualified_name": self.fully_qualified_name,
            "created": self.created,
            "last_altered": self.last_altered,
        }


class UserUsageStats:
    """Structured user usage statistics."""

    def __init__(
        self,
        user_name: str,
        query_count: int,
        total_execution_time_ms: float,
        tables_accessed: int,
    ):
        """Initialize usage stats.

        Args:
            user_name: Snowflake user
            query_count: Number of queries executed
            total_execution_time_ms: Total execution time in milliseconds
            tables_accessed: Number of unique tables accessed
        """
        self.user_name = user_name
        self.query_count = query_count
        self.total_execution_time_ms = total_execution_time_ms
        self.tables_accessed = tables_accessed

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for serialization."""
        return {
            "user_name": self.user_name,
            "query_count": self.query_count,
            "total_execution_time_ms": self.total_execution_time_ms,
            "tables_accessed": self.tables_accessed,
        }


class DownstreamUser:
    """Structured downstream user info for impact analysis."""

    def __init__(
        self,
        user_name: str,
        query_count: int,
        last_query_time: Optional[str] = None,
        first_query_time: Optional[str] = None,
    ):
        """Initialize downstream user info.

        Args:
            user_name: User identifier
            query_count: Number of queries accessing the table
            last_query_time: Most recent query timestamp
            first_query_time: Earliest query timestamp
        """
        self.user_name = user_name
        self.query_count = query_count
        self.last_query_time = last_query_time
        self.first_query_time = first_query_time

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for serialization."""
        return {
            "user_name": self.user_name,
            "query_count": self.query_count,
            "last_query_time": self.last_query_time,
            "first_query_time": self.first_query_time,
        }


class MetadataRepository:
    """Repository for accessing Snowflake metadata with caching.

    Provides high-level methods for retrieving views, lineage, and usage
    data with automatic caching and transformations.
    """

    def __init__(self, api: SnowflakeAPI, cache: Optional[CacheLayer] = None):
        """Initialize metadata repository.

        Args:
            api: SnowflakeAPI client for raw queries
            cache: CacheLayer for result caching (creates default if None)
        """
        self.api = api
        self.cache = cache or CacheLayer(default_ttl_seconds=3600)

    def get_all_views(self, force_refresh: bool = False) -> List[ViewMetadata]:
        """Retrieve all views with caching.

        Args:
            force_refresh: Skip cache and fetch from Snowflake

        Returns:
            List of ViewMetadata objects
        """
        cache_key = "all_views"

        if force_refresh:
            self.cache.invalidate(cache_key)

        def fetch_views() -> Dict[str, Any]:
            result = self.api.query_views()
            views = []
            for row in result.rows:
                view = ViewMetadata(
                    catalog=row.get("TABLE_CATALOG"),
                    schema=row.get("TABLE_SCHEMA"),
                    name=row.get("TABLE_NAME"),
                    owner=row.get("TABLE_OWNER"),
                    definition=row.get("VIEW_DEFINITION", ""),
                )
                views.append(view.to_dict())
            return {"views": views, "count": len(views)}

        cached_data = self.cache.get_or_fetch(cache_key, fetch_views)
        return [
            ViewMetadata(**view_dict) for view_dict in cached_data.get("views", [])
        ]

    def get_view_details(
        self, database: str, schema: str, view_name: str, force_refresh: bool = False
    ) -> Optional[ViewMetadata]:
        """Retrieve detailed metadata for a specific view.

        Args:
            database: Database name
            schema: Schema name
            view_name: View name
            force_refresh: Skip cache and fetch from Snowflake

        Returns:
            ViewMetadata object or None if not found
        """
        cache_key = f"view_details_{database}_{schema}_{view_name}"

        if force_refresh:
            self.cache.invalidate(cache_key)

        def fetch_details() -> Dict[str, Any]:
            result = self.api.query_view_details(database, schema, view_name)
            if not result.rows:
                return {"view": None}

            row = result.rows[0]
            view_dict = {
                "catalog": row.get("TABLE_CATALOG"),
                "schema": row.get("TABLE_SCHEMA"),
                "name": row.get("TABLE_NAME"),
                "owner": row.get("TABLE_OWNER"),
                "definition": row.get("VIEW_DEFINITION", ""),
                "created": row.get("CREATED"),
                "last_altered": row.get("LAST_ALTERED"),
            }
            return {"view": view_dict}

        cached_data = self.cache.get_or_fetch(cache_key, fetch_details)
        view_dict = cached_data.get("view")
        return ViewMetadata(**view_dict) if view_dict else None

    def get_user_usage_stats(
        self, days_back: int = 30, force_refresh: bool = False
    ) -> List[UserUsageStats]:
        """Retrieve user usage statistics with caching.

        Args:
            days_back: Number of days of history to include
            force_refresh: Skip cache and fetch from Snowflake

        Returns:
            List of UserUsageStats objects
        """
        cache_key = f"user_usage_stats_{days_back}d"

        if force_refresh:
            self.cache.invalidate(cache_key)

        def fetch_usage() -> Dict[str, Any]:
            result = self.api.query_usage_by_user(days_back=days_back)
            stats = []
            for row in result.rows:
                stat = UserUsageStats(
                    user_name=row.get("USER_NAME"),
                    query_count=row.get("query_count", 0),
                    total_execution_time_ms=row.get("total_execution_time_ms", 0.0),
                    tables_accessed=row.get("tables_accessed", 0),
                )
                stats.append(stat.to_dict())
            return {"stats": stats, "count": len(stats)}

        cached_data = self.cache.get_or_fetch(
            cache_key, fetch_usage, ttl_seconds=1800
        )  # 30 min TTL
        return [
            UserUsageStats(**stat_dict) for stat_dict in cached_data.get("stats", [])
        ]

    def get_downstream_users(
        self,
        database: str,
        schema: str,
        table: str,
        days_back: int = 30,
        force_refresh: bool = False,
    ) -> Dict[str, Any]:
        """Retrieve downstream users of a table with caching.

        Args:
            database: Database name
            schema: Schema name
            table: Table or view name
            days_back: Number of days of history
            force_refresh: Skip cache and fetch from Snowflake

        Returns:
            Dict with user stats for table consumers
        """
        cache_key = f"downstream_users_{database}_{schema}_{table}_{days_back}d"

        if force_refresh:
            self.cache.invalidate(cache_key)

        def fetch_users() -> Dict[str, Any]:
            result = self.api.query_downstream_users(
                database=database, schema=schema, table=table, days_back=days_back
            )
            users = []
            for row in result.rows:
                user = DownstreamUser(
                    user_name=row.get("USER_NAME"),
                    query_count=row.get("query_count", 0),
                    last_query_time=row.get("last_query_time"),
                    first_query_time=row.get("first_query_time"),
                )
                users.append(user.to_dict())
            return {
                "table": f"{database}.{schema}.{table}",
                "users": users,
                "user_count": len(users),
            }

        return self.cache.get_or_fetch(
            cache_key, fetch_users, ttl_seconds=1800
        )  # 30 min TTL
