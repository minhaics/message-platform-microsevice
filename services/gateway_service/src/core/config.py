import os
from pydantic_settings import BaseSettings


def _env_bool(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


class Settings(BaseSettings):
    PROJECT_NAME: str = "Messenger API Gateway"
    PROJECT_VERSION: str = "1.0.0"

    # Internal Services
    AUTH_SERVICE_URL: str = os.getenv("AUTH_SERVICE_URL", "http://auth-service:8000")
    USER_SERVICE_URL: str = os.getenv("USER_SERVICE_URL", "http://user-service:8000")
    CHAT_SERVICE_URL: str = os.getenv("CHAT_SERVICE_URL", "http://chat-service:8000")
    STORAGE_SERVICE_URL: str = os.getenv("STORAGE_SERVICE_URL", "http://storage-service:8000")
    NOTIFICATION_SERVICE_URL: str = os.getenv("NOTIFICATION_SERVICE_URL", "http://notification-service:8000")
    SEARCH_SERVICE_URL: str = os.getenv("SEARCH_SERVICE_URL", "http://search-service:8000")

    # Redis
    REDIS_HOST: str = os.getenv("REDIS_HOST", "localhost")
    REDIS_PORT: int = int(os.getenv("REDIS_PORT", 6379))

    # Security
    AUTH_SECRET_KEY: str = os.getenv("AUTH_SECRET_KEY", "7b8a9c2d1e4f3a2b1c0d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a")
    ALGORITHM: str = "HS256"
    REQUIRE_TOKEN_VERSION_CACHE: bool = _env_bool("REQUIRE_TOKEN_VERSION_CACHE", True)

    # Gateway controls
    RATE_LIMIT_REQUESTS: int = int(os.getenv("RATE_LIMIT_REQUESTS", 200))
    RATE_LIMIT_WINDOW_SECONDS: int = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", 60))
    HTTP_TIMEOUT_SECONDS: float = float(os.getenv("HTTP_TIMEOUT_SECONDS", 5.0))

    @property
    def SERVICES(self) -> dict:
        return {
            "auth": self.AUTH_SERVICE_URL,
            "user": self.USER_SERVICE_URL,
            "chat": self.CHAT_SERVICE_URL,
            "storage": self.STORAGE_SERVICE_URL,
            "notification": self.NOTIFICATION_SERVICE_URL,
            "search": self.SEARCH_SERVICE_URL,
        }

settings = Settings()
