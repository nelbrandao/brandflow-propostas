from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    database_url: str = "postgresql://propostas_nhb:propostas2026@localhost:5432/propostas_nhb"
    secret_key: str = "dev-secret-key-change-in-production-min32chars!"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080  # 7 dias
    frontend_url: str = "http://localhost:3000"

    escritorio_nome: str = "N.H. Brandão Advocacia"
    escritorio_homepage: str = "https://www.nhbadvocacia.com.br"
    escritorio_email: str = "contato@nhbadvocacia.com.br"
    escritorio_whatsapp: str = "+55 43 99103-2372"
    escritorio_instagram: str = "@nhbadvocacia"
    escritorio_endereco: str = "Londrina - PR"
    anthropic_api_key: str = ""

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
