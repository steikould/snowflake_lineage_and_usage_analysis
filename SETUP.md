# Development Setup Guide

## Prerequisites

- Python 3.9+
- Snowflake account with read-only access to INFORMATION_SCHEMA and ACCOUNT_USAGE

## Environment Configuration

### 1. Create `.env.local` file

Copy the template:
```bash
cp .env.example .env.local
```

### 2. Edit `.env.local` with your Snowflake credentials

```shell
# Snowflake Configuration
SNOWFLAKE_ACCOUNT=xy12345.us-east-1          # Your Snowflake account ID
SNOWFLAKE_USER=service_account                # Snowflake user
SNOWFLAKE_PASSWORD=your_password_here         # User password or private key
SNOWFLAKE_WAREHOUSE=COMPUTE_WH                # Warehouse name

# API Configuration (optional)
API_HOST=0.0.0.0                              # Bind address
API_PORT=8000                                 # Port number
LOG_LEVEL=INFO                                # Logging level (DEBUG, INFO, WARNING, ERROR)
```

**⚠️ Important**: `.env.local` is in `.gitignore` and will never be committed.

## Installation

```bash
# Create virtual environment (recommended)
python -m venv venv

# Activate it
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

## Running the Server

```bash
# From project root
python src/main.py

# The server starts on http://localhost:8000
# Visit http://localhost:8000/docs for interactive API documentation
```

## Configuration Precedence

Environment variables are resolved in this order:
1. **Function arguments** (if calling `main()` with args)
2. **.env.local file** (loaded automatically at startup)
3. **System environment variables**
4. **Default values** (where applicable)

### Example: Override via command line

```python
from src.main import main

# Override host/port via code
main(port=9000, host="127.0.0.1")
```

Or set in shell before running:
```bash
export API_PORT=9000
export API_HOST=127.0.0.1
python src/main.py
```

## Testing

```bash
# Run all tests
pytest tests/ -v

# Run tests with coverage report
pytest tests/ --cov=src --cov-report=html

# Run specific test file
pytest tests/test_cache.py -v
```

## Code Quality

```bash
# Format code with black
black src/ tests/

# Lint with flake8
flake8 src/ tests/

# Type checking with mypy
mypy src/
```

## Troubleshooting

### "Missing Snowflake credentials"
- Verify `.env.local` exists and is readable
- Check credentials are correct in `.env.local`
- Try: `export SNOWFLAKE_ACCOUNT=...` to test with system env vars

### "Can't connect to Snowflake"
- Verify account ID is correct format: `xy12345.us-east-1`
- Check username/password are valid
- Ensure user has access to INFORMATION_SCHEMA and ACCOUNT_USAGE
- Check firewall/network access to Snowflake

### "snowflake-connector-python not installed"
- Run: `pip install -r requirements.txt`
- Verify virtual environment is activated

## Next Steps

- Check [docs/API_ARCHITECTURE.md](../docs/API_ARCHITECTURE.md) for system design
- Review [.github/copilot-instructions.md](../.github/copilot-instructions.md) for development guidelines
- Visit `http://localhost:8000/docs` to explore API endpoints
