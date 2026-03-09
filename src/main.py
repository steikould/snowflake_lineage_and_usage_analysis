"""Entry point for Snowflake lineage and usage analysis.

Initializes API client, cache layer, and repository, then starts
the FastAPI web server for visualization and impact analysis.
"""

import logging
import os
from pathlib import Path
from typing import Optional

import uvicorn
from dotenv import load_dotenv

from metadata_repository import MetadataRepository
from snowflake_api import SnowflakeAPI, SnowflakeConnectionError
from visualization import create_app

# Load environment variables from .env.local file
env_file = Path(__file__).parent.parent / ".env.local"
if env_file.exists():
    load_dotenv(env_file)
else:
    # Fallback to system environment variables
    load_dotenv()

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


def main(
    account: Optional[str] = None,
    user: Optional[str] = None,
    password: Optional[str] = None,
    warehouse: Optional[str] = None,
    host: Optional[str] = None,
    port: Optional[int] = None,
    debug: bool = False,
) -> None:
    """Initialize and start the visualization web server.

    Configuration is loaded from (in order of precedence):
    1. Function arguments
    2. .env.local file
    3. System environment variables

    Args:
        account: Snowflake account identifier
        user: Snowflake username
        password: Snowflake password or private key
        warehouse: Snowflake warehouse name
        host: FastAPI host address
        port: FastAPI port number
        debug: Enable debug logging

    Raises:
        SnowflakeConnectionError: If Snowflake authentication fails
    """
    # Get config from args, env, or defaults
    account = account or os.getenv("SNOWFLAKE_ACCOUNT")
    user = user or os.getenv("SNOWFLAKE_USER")
    password = password or os.getenv("SNOWFLAKE_PASSWORD")
    warehouse = warehouse or os.getenv("SNOWFLAKE_WAREHOUSE", "COMPUTE_WH")
    host = host or os.getenv("API_HOST", "0.0.0.0")
    port = port or int(os.getenv("API_PORT", "8000"))

    if debug:
        logging.getLogger().setLevel(logging.DEBUG)

    logger.info("Initializing Snowflake Lineage and Usage Analysis")

    try:
        # Initialize Snowflake API client
        logger.info("Connecting to Snowflake...")
        api = SnowflakeAPI(
            account=account,
            user=user,
            password=password,
            warehouse=warehouse,
        )
        api.authenticate()

        # Initialize metadata repository with caching
        logger.info("Initializing metadata repository...")
        repository = MetadataRepository(api=api)

        # Create FastAPI application
        logger.info("Setting up visualization endpoints...")
        app = create_app(repository=repository)

        # Start web server
        logger.info(f"Starting web server on http://{host}:{port}")
        logger.info("Available endpoints:")
        logger.info("  GET /health - Health check")
        logger.info("  GET /info - Application info")
        logger.info("  GET /views - List all views")
        logger.info("  GET /views/{db}/{schema}/{view} - View details")
        logger.info("  GET /usage/by-user - User usage statistics")
        logger.info("  GET /impact/{db}/{schema}/{table} - Impact analysis")
        logger.info("  GET /docs - Interactive API documentation")

        uvicorn.run(app, host=host, port=port, log_level="info")

    except SnowflakeConnectionError as e:
        logger.error(f"Snowflake connection failed: {str(e)}")
        raise
    except KeyboardInterrupt:
        logger.info("Shutting down gracefully...")
        if api:
            api.close()
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        raise


if __name__ == "__main__":
    import sys

    try:
        main()
    except Exception as e:
        sys.exit(1)
