"""Web app visualization endpoints for Snowflake data views and usage patterns.

Provides FastAPI endpoints for:
- Interactive web UI to inspect data views and their underlying queries
- Downstream usage pattern analysis
- Impact analysis when tables change
"""

import logging
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

from metadata_repository import MetadataRepository
from snowflake_api import SnowflakeAPI

logger = logging.getLogger(__name__)


# ==================== Response Models ====================


class ViewDetailResponse(BaseModel):
    """Response model for view details."""

    catalog: str
    schema: str
    name: str
    owner: str
    definition: str
    fully_qualified_name: str
    created: Optional[str] = None
    last_altered: Optional[str] = None


class ViewListResponse(BaseModel):
    """Response model for list of views."""

    count: int
    views: List[ViewDetailResponse]


class UserUsageDetailResponse(BaseModel):
    """Response model for user usage details."""

    user_name: str
    query_count: int
    total_execution_time_ms: float
    tables_accessed: int


class UserUsageListResponse(BaseModel):
    """Response model for list of user usage stats."""

    count: int
    stats: List[UserUsageDetailResponse]


class DownstreamUserResponse(BaseModel):
    """Response model for downstream user accessing a table."""

    user_name: str
    query_count: int
    last_query_time: Optional[str] = None
    first_query_time: Optional[str] = None


class ImpactAnalysisResponse(BaseModel):
    """Response model for impact analysis on table change."""

    table: str
    user_count: int
    at_risk_users: List[DownstreamUserResponse]
    summary: Dict[str, Any]


# ==================== FastAPI App ====================


def create_app(repository: MetadataRepository) -> FastAPI:
    """Create FastAPI application with visualization endpoints.

    Args:
        repository: MetadataRepository instance for data access

    Returns:
        Configured FastAPI application
    """
    app = FastAPI(
        title="Snowflake Lineage Visualization",
        description="Interactive web API for exploring Snowflake data views and usage",
        version="0.1.0",
    )

    # ==================== Health & Info ====================

    @app.get("/health")
    def health_check() -> Dict[str, str]:
        """Health check endpoint.

        Returns:
            Status indicator
        """
        return {"status": "healthy"}

    @app.get("/info")
    def app_info() -> Dict[str, Any]:
        """Get application information.

        Returns:
            Application metadata
        """
        return {
            "name": "Snowflake Lineage Visualization",
            "version": "0.1.0",
            "endpoints": [
                "GET /views",
                "GET /views/{database}/{schema}/{view_name}",
                "GET /usage/by-user",
                "GET /impact/{database}/{schema}/{table}",
            ],
        }

    # ==================== Views Endpoints ====================

    @app.get("/views", response_model=ViewListResponse)
    def get_all_views(force_refresh: bool = Query(False)) -> ViewListResponse:
        """Retrieve all views in configured database.

        Args:
            force_refresh: Skip cache and fetch fresh data

        Returns:
            List of all views with metadata

        Raises:
            HTTPException: If Snowflake query fails
        """
        try:
            views = repository.get_all_views(force_refresh=force_refresh)
            view_responses = [
                ViewDetailResponse(**view.to_dict()) for view in views
            ]
            return ViewListResponse(count=len(view_responses), views=view_responses)
        except Exception as e:
            logger.error(f"Failed to retrieve views: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Failed to retrieve views: {str(e)}")

    @app.get(
        "/views/{database}/{schema}/{view_name}", response_model=ViewDetailResponse
    )
    def get_view_details(
        database: str, schema: str, view_name: str, force_refresh: bool = Query(False)
    ) -> ViewDetailResponse:
        """Get detailed metadata for a specific view.

        Args:
            database: Database name
            schema: Schema name
            view_name: View name
            force_refresh: Skip cache and fetch fresh data

        Returns:
            View metadata including SQL definition

        Raises:
            HTTPException: If view not found or query fails
        """
        try:
            view = repository.get_view_details(
                database, schema, view_name, force_refresh=force_refresh
            )
            if not view:
                raise HTTPException(
                    status_code=404,
                    detail=f"View {database}.{schema}.{view_name} not found",
                )
            return ViewDetailResponse(**view.to_dict())
        except Exception as e:
            logger.error(f"Failed to retrieve view details: {str(e)}")
            raise HTTPException(
                status_code=500, detail=f"Failed to retrieve view details: {str(e)}"
            )

    # ==================== Usage Endpoints ====================

    @app.get("/usage/by-user", response_model=UserUsageListResponse)
    def get_user_usage(
        days_back: int = Query(30, ge=1, le=365),
        force_refresh: bool = Query(False),
    ) -> UserUsageListResponse:
        """Get usage statistics by user.

        Args:
            days_back: Number of days of history to include (1-365)
            force_refresh: Skip cache and fetch fresh data

        Returns:
            User usage statistics sorted by query count

        Raises:
            HTTPException: If query fails
        """
        try:
            stats = repository.get_user_usage_stats(
                days_back=days_back, force_refresh=force_refresh
            )
            responses = [
                UserUsageDetailResponse(**stat.to_dict()) for stat in stats
            ]
            return UserUsageListResponse(count=len(responses), stats=responses)
        except Exception as e:
            logger.error(f"Failed to retrieve user usage: {str(e)}")
            raise HTTPException(
                status_code=500, detail=f"Failed to retrieve user usage: {str(e)}"
            )

    # ==================== Impact Analysis Endpoints ====================

    @app.get("/impact/{database}/{schema}/{table}", response_model=ImpactAnalysisResponse)
    def analyze_table_impact(
        database: str,
        schema: str,
        table: str,
        days_back: int = Query(30, ge=1, le=365),
        force_refresh: bool = Query(False),
    ) -> ImpactAnalysisResponse:
        """Analyze downstream users at risk if table schema changes.

        Identifies all users who reference this table in their queries
        and provides usage patterns to assess impact of changes.

        Args:
            database: Database name
            schema: Schema name
            table: Table or view name
            days_back: Days of history to analyze (1-365)
            force_refresh: Skip cache and fetch fresh data

        Returns:
            Impact analysis with list of at-risk users and usage summary

        Raises:
            HTTPException: If analysis fails
        """
        try:
            downstream_data = repository.get_downstream_users(
                database, schema, table, days_back=days_back, force_refresh=force_refresh
            )

            at_risk_users = [
                DownstreamUserResponse(**user_dict)
                for user_dict in downstream_data.get("users", [])
            ]

            # Calculate summary statistics
            summary = {
                "total_at_risk_users": downstream_data.get("user_count", 0),
                "analysis_period_days": days_back,
                "most_active_user": (
                    at_risk_users[0].user_name if at_risk_users else None
                ),
                "max_queries_by_user": (
                    at_risk_users[0].query_count if at_risk_users else 0
                ),
            }

            return ImpactAnalysisResponse(
                table=downstream_data.get("table"),
                user_count=downstream_data.get("user_count", 0),
                at_risk_users=at_risk_users,
                summary=summary,
            )
        except Exception as e:
            logger.error(f"Failed to analyze table impact: {str(e)}")
            raise HTTPException(
                status_code=500, detail=f"Failed to analyze table impact: {str(e)}"
            )

    return app
