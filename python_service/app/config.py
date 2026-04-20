from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Base de datos
    database_url:      str = "postgresql+asyncpg://fittracker:password@localhost/fittracker_v2"
    database_url_sync: str = "postgresql://fittracker:password@localhost/fittracker_v2"

    # Seguridad interna Node ↔ Python
    internal_api_secret: str = "changeme"

    # LLM
    openai_api_key: str = ""

    # YOLO
    yolo_model_path: str = "/models/yolov8n-pose.pt"

    # Feature flags
    feature_yolo_enabled: bool = False
    feature_rag_enabled:  bool = False

    environment: str = "development"

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache
def get_settings() -> Settings:
    return Settings()
