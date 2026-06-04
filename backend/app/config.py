from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # This acts as a fallback; Docker Compose will inject your final aryan_admin string over it
    DATABASE_URL: str = "postgresql://postgres:securepassword@db:5432/inventory"
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Enterprise Inventory & Order Management System"

    model_config = SettingsConfigDict(case_sensitive=True, env_file=".env")

settings = Settings()