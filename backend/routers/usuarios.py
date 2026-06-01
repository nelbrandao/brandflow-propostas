from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.connection import get_db
from auth.roles import get_usuario_atual, requer_admin, PERFIL_LABELS
from auth.users import hash_senha
from models.usuario import Usuario, PerfilAcesso
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/usuarios", tags=["usuarios"])


class UsuarioIn(BaseModel):
    nome: str
    email: str
    senha: Optional[str] = None
    perfil: str = PerfilAcesso.advogado
    ativo: bool = True


def _ser(u: Usuario) -> dict:
    return {
        "id": str(u.id),
        "nome": u.nome,
        "email": u.email,
        "perfil": u.perfil,
        "perfil_label": PERFIL_LABELS.get(u.perfil, u.perfil),
        "ativo": u.ativo,
        "criado_em": u.criado_em.isoformat() if u.criado_em else None,
        "ultimo_acesso": u.ultimo_acesso.isoformat() if u.ultimo_acesso else None,
    }


@router.get("")
def listar(db: Session = Depends(get_db), _=Depends(requer_admin)):
    return [_ser(u) for u in db.query(Usuario).order_by(Usuario.nome).all()]


@router.post("", status_code=201)
def criar(body: UsuarioIn, db: Session = Depends(get_db), _=Depends(requer_admin)):
    if db.query(Usuario).filter(Usuario.email == body.email).first():
        raise HTTPException(409, "E-mail já cadastrado")
    if not body.senha:
        raise HTTPException(400, "Senha obrigatória")
    u = Usuario(
        nome=body.nome, email=body.email,
        senha_hash=hash_senha(body.senha),
        perfil=body.perfil, ativo=body.ativo,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return _ser(u)


@router.put("/{uid}")
def atualizar(uid: str, body: UsuarioIn, db: Session = Depends(get_db), _=Depends(requer_admin)):
    u = db.query(Usuario).filter(Usuario.id == uid).first()
    if not u:
        raise HTTPException(404, "Usuário não encontrado")
    u.nome   = body.nome
    u.email  = body.email
    u.perfil = body.perfil
    u.ativo  = body.ativo
    if body.senha:
        u.senha_hash = hash_senha(body.senha)
    db.commit()
    db.refresh(u)
    return _ser(u)


@router.patch("/{uid}/senha")
def trocar_senha(uid: str, nova_senha: str, db: Session = Depends(get_db), usuario=Depends(get_usuario_atual)):
    if str(usuario.id) != uid and usuario.perfil != PerfilAcesso.admin:
        raise HTTPException(403, "Sem permissão")
    u = db.query(Usuario).filter(Usuario.id == uid).first()
    if not u:
        raise HTTPException(404, "Usuário não encontrado")
    u.senha_hash = hash_senha(nova_senha)
    db.commit()
    return {"ok": True}
