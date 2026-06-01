import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from database.connection import get_engine, Base, get_session_local

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger(__name__)


def _criar_tabelas():
    import models  # noqa — garante que todos os modelos sejam importados
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    logger.info("Tabelas criadas/verificadas.")


def _seed():
    from database.seed import seed_database
    SessionLocal = get_session_local()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Inicializando BrandFlow Propostas — N.H. Brandão Advocacia...")
    _criar_tabelas()
    _seed()
    logger.info("Sistema pronto.")
    yield
    logger.info("Sistema encerrado.")


settings = get_settings()

app = FastAPI(
    title="BrandFlow Propostas — N.H. Brandão Advocacia",
    version="1.0.0",
    description="Sistema interno de elaboração e gestão de propostas de honorários advocatícios.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
from routers.auth import router as auth_router
from routers.usuarios import router as usuarios_router
from routers.responsaveis import router as responsaveis_router
from routers.clientes import router as clientes_router
from routers.catalogo import router as catalogo_router
from routers.propostas import router as propostas_router
from routers.aceite import router as aceite_router
from routers.ia import router as ia_router

app.include_router(auth_router)
app.include_router(usuarios_router)
app.include_router(responsaveis_router)
app.include_router(clientes_router)
app.include_router(catalogo_router)
app.include_router(propostas_router)
app.include_router(aceite_router)
app.include_router(ia_router)


@app.get("/health")
def health():
    return {"status": "ok", "sistema": "BrandFlow Propostas — N.H. Brandão Advocacia"}


@app.get("/")
def root():
    return {"sistema": "BrandFlow Propostas — N.H. Brandão Advocacia", "versao": "1.0.0"}
