# Snowflake Lineage API Architecture

## Overview

The API layer provides structured access to Snowflake metadata and usage data with local caching and automatic fallback patterns.

## Components

### 1. **SnowflakeAPI** (`src/snowflake_api.py`)
Direct API client for querying Snowflake INFORMATION_SCHEMA and ACCOUNT_USAGE views.

**Key Methods**:
- `query_views()` - Retrieve all views with definitions
- `query_table_lineage()` - Find upstream table dependencies
- `query_usage_by_user()` - Aggregate user query statistics
- `query_downstream_users()` - Find users accessing specific table
- `query_view_details()` - Get detailed metadata for a view

**Connection Pattern**:
```python
api = SnowflakeAPI(
    account="xy12345.us-east-1",
    user="service_account",
    password="***",
    warehouse="COMPUTE_WH"
)
api.authenticate()
result = api.query_views()
```

### 2. **CacheLayer** (`src/cache.py`)
Pluggable caching layer supporting multiple backends.

**Features**:
- TTL-based expiration (default: 1 hour)
- In-memory cache implementation (MemoryCacheStore)
- Extensible interface for future backends (SQLite, PostgreSQL, Redis)
- Cache invalidation and refresh controls

**Extension Pattern** (for database caching):
```python
class SQLiteCacheStore(CacheStore):
    def get(self, key: str) -> Optional[Dict]:
        # Query SQLite
        pass

    def set(self, key: str, value: Dict, ttl_seconds: int) -> None:
        # Insert into SQLite with expiration timestamp
        pass
```

Then use:
```python
cache = CacheLayer(store=SQLiteCacheStore(db_path="cache.db"))
```

### 3. **MetadataRepository** (`src/metadata_repository.py`)
High-level repository combining API calls, caching, and data transformation.

**Features**:
- Cache-first retrieval with automatic API fallback
- Structured data transformation (ViewMetadata, UserUsageStats objects)
- Force refresh capability for real-time updates
- Optimized TTLs for different data types

**Usage Pattern**:
```python
repo = MetadataRepository(api=api, cache=cache)

# Get all views (cached, 1 hour TTL)
views = repo.get_all_views()

# Force fresh data from Snowflake
views = repo.get_all_views(force_refresh=True)

# Get downstream users accessing a table (30 min cache)
users = repo.get_downstream_users(
    database="PROD_DB",
    schema="ANALYTICS",
    table="SALES_VIEW"
)
```

### 4. **Visualization API** (`src/visualization.py`)
FastAPI application providing REST endpoints for web UI and programmatic access.

**Endpoints**:
- `GET /views` - List all views
- `GET /views/{database}/{schema}/{view_name}` - View details
- `GET /usage/by-user` - User usage statistics
- `GET /impact/{database}/{schema}/{table}` - Impact analysis

## Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│  Web App / CLI Request                                      │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
         ┌───────────────────────────┐
         │  MetadataRepository       │
         │  (transform + validate)   │
         └────┬──────────────────┬───┘
              │                  │
              ▼ (cache hit)       │
         ┌─────────────┐          │
         │ CacheLayer  │          │ (cache miss)
         │ (TTL, store)│          │
         └─────────────┘          │
                                  ▼
                         ┌──────────────────┐
                         │ SnowflakeAPI     │
                         │ (INFORMATION_    │
                         │  SCHEMA queries) │
                         └──────────────────┘
                                  │
                                  ▼
                         ┌──────────────────┐
                         │ Snowflake (REST) │
                         └──────────────────┘
```

## Cache Strategy

| Data Type | TTL | Use Case |
|-----------|-----|----------|
| Views (catalog) | 1 hour | Stable metadata, infrequent changes |
| User usage stats | 30 min | Near real-time activity tracking |
| Downstream users | 30 min | Impact analysis updates |

## Error Handling

All API operations cascade gracefully:
- Cache hit → return immediately
- Cache miss + API success → cache result, return
- API failure → log error, try expired cache data if available
- All failures → raise `SnowflakeConnectionError`

This ensures the system remains responsive even during Snowflake downtime.

## Future Extensibility

### Add SQLite Persistent Cache
```python
# Create sqlite_cache_store.py
import sqlite3

class SQLiteCacheStore(CacheStore):
    def __init__(self, db_path: str = "metadata_cache.db"):
        self.db = sqlite3.connect(db_path)
        self._init_db()

    def get(self, key: str) -> Optional[Dict]:
        cursor = self.db.execute(
            "SELECT data FROM cache WHERE key = ? AND expires_at > ?",
            (key, time.time())
        )
        row = cursor.fetchone()
        return json.loads(row[0]) if row else None

    def set(self, key: str, value: Dict, ttl_seconds: int) -> None:
        self.db.execute(
            "INSERT OR REPLACE INTO cache (key, data, expires_at) VALUES (?, ?, ?)",
            (key, json.dumps(value), time.time() + ttl_seconds)
        )
        self.db.commit()
```

Then use in repo:
```python
persistent_cache = CacheLayer(
    store=SQLiteCacheStore("cache.db")
)
repo = MetadataRepository(api=api, cache=persistent_cache)
```

### Add PostgreSQL Backend Cache
```python
class PostgresCacheStore(CacheStore):
    def __init__(self, connection_string: str):
        self.conn = psycopg2.connect(connection_string)
        # Similar patterns as SQLite implementation
```

### Add Redis Cache
```python
class RedisCacheStore(CacheStore):
    def __init__(self, redis_url: str = "redis://localhost:6379/0"):
        self.client = redis.from_url(redis_url)

    def get(self, key: str) -> Optional[Dict]:
        data = self.client.get(key)
        return json.loads(data) if data else None

    def set(self, key: str, value: Dict, ttl_seconds: int) -> None:
        self.client.setex(key, ttl_seconds, json.dumps(value))
```

## Security Considerations

1. **Credential Management**
   - All Snowflake credentials passed via environment variables or constructor args
   - Never logged except at DEBUG level
   - Use read-only service account in Snowflake

2. **Query Injection**
   - All user inputs sanitized before SQL construction
   - Consider parameterized queries for production

3. **Cache Data**
   - Cache contains non-sensitive metadata only
   - No passwords or authentication tokens cached
   - Metadata cached locally with standard TTL expiration

4. **API Endpoint Security**
   - Add authentication/authorization layer before production use
   - Consider API key or OAuth2 for access control
   - Rate limiting recommended for public endpoints
