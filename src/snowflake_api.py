"""Snowflake API client for querying metadata and usage patterns.

Provides direct API calls to Snowflake INFORMATION_SCHEMA and QUERY_HISTORY
for lineage and usage data retrieval.
"""

import logging
import os
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)


class SnowflakeLineageError(Exception):
    """Base exception for Snowflake lineage operations."""

    pass


class SnowflakeConnectionError(SnowflakeLineageError):
    """Raised when Snowflake connection fails."""

    pass


class QueryResult(BaseModel):
    """Structured query result from Snowflake."""

    rows: List[Dict[str, Any]] = Field(default_factory=list)
    row_count: int = 0
    execution_time_ms: float = 0.0


class SnowflakeAPI:
    """Direct API client for Snowflake metadata queries.

    Handles authentication and executes raw queries against Snowflake
    INFORMATION_SCHEMA and QUERY_HISTORY views.
    """

    def __init__(
        self,
        account: Optional[str] = None,
        user: Optional[str] = None,
        password: Optional[str] = None,
        warehouse: str = "COMPUTE_WH",
        database: str = "SNOWFLAKE",
        schema: str = "INFORMATION_SCHEMA",
    ):
        """Initialize Snowflake API client.

        Credentials are resolved from (in order of precedence):
        1. Explicit arguments to this constructor
        2. Environment variables (SNOWFLAKE_ACCOUNT, SNOWFLAKE_USER, SNOWFLAKE_PASSWORD)
        3. .env.local file (if loaded by caller)

        Args:
            account: Snowflake account identifier (e.g., 'xy12345.us-east-1')
            user: Snowflake username
            password: Snowflake password or private key
            warehouse: Warehouse name for queries
            database: Default database (SNOWFLAKE for metadata)
            schema: Default schema (INFORMATION_SCHEMA)

        Raises:
            SnowflakeConnectionError: If required credentials are missing
        """
        self.account = account or os.getenv("SNOWFLAKE_ACCOUNT")
        self.user = user or os.getenv("SNOWFLAKE_USER")
        self.password = password or os.getenv("SNOWFLAKE_PASSWORD")
        self.warehouse = warehouse
        self.database = database
        self.schema = schema

        if not all([self.account, self.user, self.password]):
            raise SnowflakeConnectionError(
                "Missing Snowflake credentials. Provide via arguments or "
                "SNOWFLAKE_ACCOUNT, SNOWFLAKE_USER, SNOWFLAKE_PASSWORD env vars. "
                "Or create .env.local with these variables."
            )

        self._connection: Optional[Any] = None

    def authenticate(self) -> None:
        """Authenticate with Snowflake and establish connection.

        Raises:
            SnowflakeConnectionError: If authentication fails
        """
        try:
            # Import here to make snowflake-connector optional until needed
            import snowflake.connector

            logger.debug(f"Authenticating to Snowflake account: {self.account}")
            self._connection = snowflake.connector.connect(
                user=self.user,
                password=self.password,
                account=self.account,
                warehouse=self.warehouse,
                database=self.database,
                schema=self.schema,
            )
            logger.info("Snowflake authentication successful")
        except ImportError:
            raise SnowflakeConnectionError(
                "snowflake-connector-python not installed. "
                "Run: pip install snowflake-connector-python"
            )
        except Exception as e:
            raise SnowflakeConnectionError(
                f"Failed to authenticate with Snowflake: {str(e)}"
            ) from e

    def query_views(self) -> QueryResult:
        """Retrieve all views from current database.

        Returns:
            QueryResult containing view metadata (name, owner, definition SQL)

        Raises:
            SnowflakeConnectionError: If query fails
        """
        query = """
        SELECT
            TABLE_CATALOG,
            TABLE_SCHEMA,
            TABLE_NAME,
            TABLE_OWNER,
            VIEW_DEFINITION
        FROM INFORMATION_SCHEMA.VIEWS
        WHERE TABLE_SCHEMA NOT IN ('INFORMATION_SCHEMA', 'ACCOUNT_USAGE')
        ORDER BY TABLE_SCHEMA, TABLE_NAME
        """

        return self._execute_query(query, "query_views")

    def query_table_lineage(self, database: str, schema: str, table: str) -> QueryResult:
        """Retrieve upstream table dependencies for a given view/table.

        Args:
            database: Database name
            schema: Schema name
            table: Table or view name

        Returns:
            QueryResult containing parent table references

        Raises:
            SnowflakeConnectionError: If query fails
        """
        # Query QUERY_HISTORY to find tables referenced by this view/table
        query = f"""
        SELECT DISTINCT
            OBJECT_DELETED,
            REFERENCED_OBJECTS
        FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
        WHERE QUERY_TEXT ILIKE '%{schema}.{table}%'
        AND EXECUTION_STATUS = 'SUCCESS'
        LIMIT 1000
        """

        return self._execute_query(query, "query_table_lineage")

    def query_usage_by_user(self, days_back: int = 30) -> QueryResult:
        """Retrieve query usage statistics by user over time period.

        Args:
            days_back: Number of days of history to retrieve (default: 30)

        Returns:
            QueryResult containing user, query count, total execution time

        Raises:
            SnowflakeConnectionError: If query fails
        """
        query = f"""
        SELECT
            USER_NAME,
            COUNT(*) as query_count,
            SUM(EXECUTION_TIME) as total_execution_time_ms,
            COUNT(DISTINCT DATABASE_NAME || '.' || SCHEMA_NAME || '.' || TABLE_NAME) as tables_accessed
        FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
        WHERE EXECUTION_STATUS = 'SUCCESS'
        AND START_TIME >= DATEADD(day, -{days_back}, CURRENT_TIMESTAMP())
        GROUP BY USER_NAME
        ORDER BY query_count DESC
        """

        return self._execute_query(query, "query_usage_by_user")

    def query_downstream_users(
        self, database: str, schema: str, table: str, days_back: int = 30
    ) -> QueryResult:
        """Find users querying a specific table in last N days.

        Args:
            database: Database name
            schema: Schema name
            table: Table or view name
            days_back: Number of days of history (default: 30)

        Returns:
            QueryResult containing users and their query patterns

        Raises:
            SnowflakeConnectionError: If query fails
        """
        query = f"""
        SELECT DISTINCT
            USER_NAME,
            COUNT(*) as query_count,
            MAX(START_TIME) as last_query_time,
            MIN(START_TIME) as first_query_time
        FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
        WHERE QUERY_TEXT ILIKE '%{database}.{schema}.{table}%'
        AND EXECUTION_STATUS = 'SUCCESS'
        AND START_TIME >= DATEADD(day, -{days_back}, CURRENT_TIMESTAMP())
        GROUP BY USER_NAME
        ORDER BY query_count DESC
        """

        return self._execute_query(query, "query_downstream_users")

    def query_view_details(
        self, database: str, schema: str, view_name: str
    ) -> QueryResult:
        """Get detailed metadata for a specific view.

        Args:
            database: Database name
            schema: Schema name
            view_name: View name

        Returns:
            QueryResult containing view definition and metadata

        Raises:
            SnowflakeConnectionError: If query fails
        """
        query = f"""
        SELECT
            TABLE_CATALOG,
            TABLE_SCHEMA,
            TABLE_NAME,
            TABLE_OWNER,
            VIEW_DEFINITION,
            CREATED,
            LAST_ALTERED
        FROM INFORMATION_SCHEMA.VIEWS
        WHERE TABLE_CATALOG = '{database}'
        AND TABLE_SCHEMA = '{schema}'
        AND TABLE_NAME = '{view_name}'
        """

        return self._execute_query(query, "query_view_details")

    def _execute_query(self, query: str, operation_name: str) -> QueryResult:
        """Execute raw query against Snowflake.

        Args:
            query: SQL query string
            operation_name: Descriptive name for logging

        Returns:
            QueryResult with rows and metadata

        Raises:
            SnowflakeConnectionError: If query execution fails
        """
        if not self._connection:
            self.authenticate()

        try:
            logger.debug(f"Executing {operation_name}: {query[:100]}...")
            cursor = self._connection.cursor()
            cursor.execute(query)
            rows = [dict(zip([col[0] for col in cursor.description], row))
                    for row in cursor.fetchall()]
            result = QueryResult(rows=rows, row_count=len(rows), execution_time_ms=0.0)
            logger.info(f"{operation_name} returned {result.row_count} rows")
            return result
        except Exception as e:
            raise SnowflakeConnectionError(
                f"Query execution failed ({operation_name}): {str(e)}"
            ) from e

    def close(self) -> None:
        """Close Snowflake connection."""
        if self._connection:
            self._connection.close()
            logger.info("Snowflake connection closed")
