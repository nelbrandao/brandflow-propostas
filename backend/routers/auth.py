from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from database.connection import get_db
from auth.users import autenticar_usuario
from auth.jwt import criar_token
from auth.roles import get_usuario_atual
from auth.roles import PERFIL_LABELS

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    usuario = autenticar_usuario(db, form.username, form.password)
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos",
        )
    token = criar_token({"sub": usuario.email, "perfil": usuario.perfil})
    return {
        "access_token": token,
        "token_type": "bearer",
        "usuario": {
            "id": str(usuario.id),
            "nome": usuario.nome,
            "email": usuario.email,
            "perfil": usuario.perfil,
            "perfil_label": PERFIL_LABELS.get(usuario.perfil, usuario.perfil),
        },
    }


@router.get("/me")
def me(usuario=Depends(get_usuario_atual)):
    return {
        "id": str(usuario.id),
        "nome": usuario.nome,
        "email": usuario.email,
        "perfil": usuario.perfil,
        "perfil_label": PERFIL_LABELS.get(usuario.perfil, usuario.perfil),
        "ultimo_acesso": usuario.ultimo_acesso.isoformat() if usuario.ultimo_acesso else None,
    }
