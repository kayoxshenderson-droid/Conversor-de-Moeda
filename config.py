from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

DATABASE_PATH = BASE_DIR / "currencyflow.db"

API_URL = "https://api.frankfurter.dev/v2"

REQUEST_TIMEOUT = 15

MAX_AMOUNT = 1_000_000_000

DEFAULT_BASE = "BRL"
DEFAULT_TARGET = "USD"

HISTORY_LIMIT = 100
