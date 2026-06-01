from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.connection import get_db
from auth.roles import get_usuario_atual, requer_admin
from models.responsavel import Responsavel
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/responsaveis", tags=["responsaveis"])


class ResponsavelIn(BaseModel):
    nome: str
    nome_curto: Optional[str] = None
    oab: str
    email: Optional[str] = None
    ativo: bool = True


def _ser(r: Responsavel) -> dict:
    return {
        "id": str(r.id),
        "nome": r.nome,
        "nome_curto": r.nome_curto,
        "oab": r.oab,
        "email": r.email,
        "ativo": r.ativo,
    }


@router.get("")
def listar(db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    return [_ser(r) for r in db.query(Responsavel).filter(Responsavel.ativo == True).order_by(Responsavel.nome).all()]


@router.get("/todos")
def listar_todos(db: Session = Depends(get_db), _=Depends(requer_admin)):
    return [_ser(r) for r in db.query(Responsavel).order_by(Responsavel.nome).all()]


@router.post("", status_code=201)
def criar(body: ResponsavelIn, db: Session = Depends(get_db), _=Depends(requer_admin)):
    r = Responsavel(**body.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return _ser(r)


@router.put("/{rid}")
def atualizar(rid: str, body: ResponsavelIn, db: Session = Depends(get_db), _=Depends(requer_admin)):
    r = db.query(Responsavel).filter(Responsavel.id == rid).first()
    if not r:
        raise HTTPException(404, "Responsável não encontrado")
    for k, v in body.model_dump().items():
        setattr(r, k, v)
    db.commit()
    db.refresh(r)
    return _ser(r)
