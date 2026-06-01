from sqlalchemy.orm import Session
from models.usuario import Usuario
from passlib.context import CryptContext
from datetime import datetime, timezone

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verificar_senha(senha: str, hash: str) -> bool:
    return pwd_context.verify(senha, hash)


def hash_senha(senha: str) -> str:
    return pwd_context.hash(senha)


def buscar_usuario_por_email(db: Session, email: str) -> Usuario | None:
    return db.query(Usuario).filter(Usuario.email == email, Usuario.ativo == True).first()


def autenticar_usuario(db: Session, email: str, senha: str) -> Usuario | None:
    usuario = buscar_usuario_por_email(db, email)
    if not usuario or not verificar_senha(senha, usuario.senha_hash):
        return None
    usuario.ultimo_acesso = datetime.now(timezone.utc)
    db.commit()
    return usuario
