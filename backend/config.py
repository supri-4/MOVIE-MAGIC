import os


class Config:
    """Application configuration loaded from environment variables (never hardcoded)."""

    SECRET_KEY = os.environ.get("FLASK_SECRET_KEY") or os.urandom(32)
    STORAGE_MODE = os.environ.get("STORAGE_MODE", "auto").lower()  # auto | dynamodb | sqlite
    AWS_REGION = os.environ.get("AWS_REGION", os.environ.get("AWS_DEFAULT_REGION", "ap-south-1"))
    DYNAMODB_TABLE_PREFIX = os.environ.get("DYNAMODB_TABLE_PREFIX", "MovieMagic_")
    SNS_TOPIC_ARN = os.environ.get("SNS_TOPIC_ARN", "").strip()
    SQLITE_DB_PATH = os.environ.get(
        "SQLITE_DB_PATH",
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "movie_magic_3d.db"),
    )
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
