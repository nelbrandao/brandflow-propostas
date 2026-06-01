from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database.connection import get_db
from auth.roles import get_usuario_atual, requer_editor, requer_admin
from models.catalogo import CatalogoServico
from pydantic import BaseModel
from typing import Optional
from decimal import Decimal

router = APIRouter(prefix="/api/catalogo", tags=["catalogo"])


class ServicoIn(BaseModel):
    nome: str
    area_juridica: str
    tipo_servico: str  # recorrente | especifico | ambos
    descricao_cliente: Optional[str] = None
    descricao_interna: Optional[str] = None
    escopo_incluido: Optional[str] = None
    itens_nao_incluidos: Optional[str] = None
    documentos_necessarios: Optional[str] = None
    honorario_sugerido: Optional[Decimal] = None
    percentual_exito_padrao: Optional[Decimal] = Decimal("30")
    template_proposta: Optional[str] = None
    template_clausula: Optional[str] = None
    template_procuracao: Optional[str] = None
    tags: Optional[str] = None
    status: str = "ativo"
    ordem: int = 0


def _ser(s: CatalogoServico) -> dict:
    return {
        "id": str(s.id),
        "nome": s.nome,
        "area_juridica": s.area_juridica,
        "tipo_servico": s.tipo_servico,
        "descricao_cliente": s.descricao_cliente,
        "descricao_interna": s.descricao_interna,
        "escopo_incluido": s.escopo_incluido,
        "itens_nao_incluidos": s.itens_nao_incluidos,
        "documentos_necessarios": s.documentos_necessarios,
        "honorario_sugerido": float(s.honorario_sugerido) if s.honorario_sugerido else None,
        "percentual_exito_padrao": float(s.percentual_exito_padrao) if s.percentual_exito_padrao else 30,
        "template_proposta": s.template_proposta,
        "tags": s.tags,
        "status": s.status,
        "ordem": s.ordem,
    }


@router.get("")
def listar(
    area: Optional[str] = Query(None),
    tipo: Optional[str] = Query(None),
    status: Optional[str] = Query("ativo"),
    db: Session = Depends(get_db),
    _=Depends(get_usuario_atual),
):
    qs = db.query(CatalogoServico)
    if status:
        qs = qs.filter(CatalogoServico.status == status)
    if area:
        qs = qs.filter(CatalogoServico.area_juridica == area)
    if tipo and tipo != "ambos":
        qs = qs.filter(CatalogoServico.tipo_servico.in_([tipo, "ambos"]))
    return [_ser(s) for s in qs.order_by(CatalogoServico.ordem, CatalogoServico.nome).all()]


@router.get("/{sid}")
def buscar(sid: str, db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    s = db.query(CatalogoServico).filter(CatalogoServico.id == sid).first()
    if not s:
        raise HTTPException(404, "Serviço não encontrado")
    return _ser(s)


@router.post("", status_code=201)
def criar(body: ServicoIn, db: Session = Depends(get_db), _=Depends(requer_editor)):
    s = CatalogoServico(**body.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    return _ser(s)


@router.put("/{sid}")
def atualizar(sid: str, body: ServicoIn, db: Session = Depends(get_db), _=Depends(requer_editor)):
    s = db.query(CatalogoServico).filter(CatalogoServico.id == sid).first()
    if not s:
        raise HTTPException(404, "Serviço não encontrado")
    for k, v in body.model_dump().items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return _ser(s)


@router.patch("/{sid}/status")
def mudar_status(sid: str, status: str, db: Session = Depends(get_db), _=Depends(requer_editor)):
    if status not in ("ativo", "inativo"):
        raise HTTPException(400, "Status inválido")
    s = db.query(CatalogoServico).filter(CatalogoServico.id == sid).first()
    if not s:
        raise HTTPException(404, "Serviço não encontrado")
    s.status = status
    db.commit()
    return {"ok": True}
