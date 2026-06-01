import os
import time
import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

logger = logging.getLogger(__name__)


def get_database_url() -> str:
    url = os.environ.get("DATABASE_URL", "")
    if not url:
        from app.config import get_settings
        url = get_settings().database_url
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    return url


def criar_engine_com_retry(max_tentativas: int = 10, espera_segundos: int = 3):
    url = get_database_url()
    for tentativa in range(1, max_tentativas + 1):
        try:
            engine = create_engine(url, pool_pre_ping=True, pool_size=5, max_overflow=10)
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info(f"Banco conectado (tentativa {tentativa})")
            return engine
        except Exception as e:
            logger.warning(f"Tentativa {tentativa}/{max_tentativas}: {e}")
            if tentativa < max_tentativas:
                time.sleep(espera_segundos)
    raise RuntimeError(f"Não foi possível conectar ao banco após {max_tentativas} tentativas.")


_engine = None
_SessionLocal = None


def get_engine():
    global _engine
    if _engine is None:
        _engine = criar_engine_com_retry()
    return _engine


def get_session_local():
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=get_engine())
    return _SessionLocal


class Base(DeclarativeBase):
    pass


def get_db():
    SessionLocal = get_session_local()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
