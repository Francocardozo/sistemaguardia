import os
from pydantic import BaseModel


class Settings(BaseModel):
    APP_NAME: str = "Sistema de Guardia • Guardia & Triage Hospitalario"
    APP_VERSION: str = "2.1.0"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./guardia_hospitalaria.db")
    CORS_ORIGINS: list[str] = [
        o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()
    ]
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    SEED_DEMO_DATA: bool = os.getenv("SEED_DEMO_DATA", "true").lower() == "true"


settings = Settings()
