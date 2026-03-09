# Snowflake Lineage and Usage Analysis - AI Agent Instructions

## Project Overview

**Purpose**: Analyze data lineage and usage patterns in Snowflake environments to track data dependencies, impact analysis, and resource utilization.

**Status**: Early-stage Python project (no source code committed yet)

## Development Approach

**Principle**: Build only what's needed to achieve the target function. Avoid over-engineering or unnecessary scaffolding.

- Start with **minimal viable implementation** for each feature
- Add structure/abstraction only when complexity demands it
- Implement features incrementally; expand architecture as needed
- Prefer focused, working code over comprehensive frameworks
- Test each function locally before committing

## Tech Stack

- **Language**: Python 3.9+
- **Primary Dependencies**:
  - `snowflake-connector-python` - Snowflake API integration
  - `pandas` - Data manipulation
  - `requests` - HTTP handling
  - `pydantic` - Data validation
  - `click` or `typer` - CLI utilities
- **Testing**: `pytest` with coverage
- **Dev Tools**: `black`, `flake8`, `mypy` for code quality

## Code Style

- **Formatting**: Use `black` (line length: 88)
- **Linting**: Follow `flake8` defaults
- **Type Hints**: Mandatory for all functions and classes (mypy strict mode)
- **Naming**: `snake_case` for functions/vars, `PascalCase` for classes
- **Docstrings**: Google-style docstrings for all public functions/modules

Example:
```python
def analyze_table_lineage(table_id: str, catalog: SnowflakeCatalog) -> LineageResult:
    """Analyze upstream and downstream lineage for a Snowflake table.
    
    Args:
        table_id: Fully qualified table name (db.schema.table)
        catalog: Snowflake catalog connection
    
    Returns:
        LineageResult containing parent/child tables
    """
```

## Architecture

**Minimal Approach**: Build modules only as features require them. Start with a single entry point and expand structure incrementally.

**Current Template** (add only when needed):
```
src/
  __init__.py
  main.py                # Entry point for current feature
  [feature_module].py    # Add module only when implementing that feature
tests/
  test_[feature].py      # One test file per feature
```

**Expand to layers only when complexity warrants it**:
- `src/api/` → When integrating multiple Snowflake query patterns
- `src/lineage/` → When implementing multiple lineage algorithms
- `src/usage/` → When aggregating multiple metric types
- `src/cli/` → When CLI commands exceed a single file

**Key Patterns** (use when applicable):
- Dependency injection for Snowflake connections
- Result caching to minimize API calls
- Logging for debugging API interactions

## Build and Test

```bash
# Install only what's needed for current feature
pip install -r requirements.txt

# Run tests for implemented modules
pytest tests/ -v

# Type checking (add mypy when type hints are added)
# mypy src/

# Code formatting (as you add code)
black src/ tests/
```

**Add dev dependencies gradually** as features require them (pytest, black, mypy, etc.).

## Project Conventions

- **Error Handling**: Create custom exception classes inheriting from `SnowflakeLineageError`
- **Configuration**: Use environment variables prefixed with `SNOWFLAKE_` for API credentials
- **Logging**: Use Python's `logging` module; enable DEBUG for troubleshooting
- **API Queries**: Cache query results with TTL to reduce Snowflake load
- **CLI**: Use Click/typer decorators for command structure

## Integration Points

- **Snowflake Account**: Requires account name, user, password/key pair auth
- **Query Metadata**: Pulls from `INFORMATION_SCHEMA` views and `QUERY_HISTORY`
- **External Export**: Provide JSON/CSV export capabilities for lineage graphs

## Security

- **Credentials**: Use `.env.local` file for development (see `.env.example`)
- **Environment Variables**: Prefix with `SNOWFLAKE_` for Snowflake config
- **.env.local**: Never commit (in `.gitignore`)
- **Scope**: Use read-only Snowflake role for service account
- **Secrets**: Sensitive values logged at DEBUG level only
- **Validation**: Sanitize all user inputs before SQL query construction

---

**Last Updated**: March 9, 2026 | **Next Review**: After first major feature implementation
