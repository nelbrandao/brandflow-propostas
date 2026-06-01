from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database.connection import get_db
from auth.roles import get_usuario_atual, requer_editor
from models.cliente import Cliente
from pydantic import BaseModel
from typing import Optional
from datetime import date

router = APIRouter(prefix="/api/clientes", tags=["clientes"])


class ClienteIn(BaseModel):
    tipo_pessoa: str  # pf | pj
    email: Optional[str] = None
    whatsapp: Optional[str] = None
    endereco: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None
    cep: Optional[str] = None
    observacoes_internas: Optional[str] = None
    # PF
    nome_completo: Optional[str] = None
    cpf: Optional[str] = None
    rg: Optional[str] = None
    data_nascimento: Optional[date] = None
    estado_civil: Optional[str] = None
    nacionalidade: Optional[str] = None
    profissao: Optional[str] = None
    # PJ
    razao_social: Optional[str] = None
    cnpj: Optional[str] = None
    nome_fantasia: Optional[str] = None
    inscricao_estadual: Optional[str] = None
    inscricao_municipal: Optional[str] = None
    representante_legal: Optional[str] = None
    cpf_representante: Optional[str] = None
    cargo_representante: Optional[str] = None
    ramo_atividade: Optional[str] = None


def _ser(c: Cliente) -> dict:
    return {
        "id": str(c.id),
        "tipo_pessoa": c.tipo_pessoa,
        "nome_display": c.nome_display,
        "documento_display": c.documento_display,
        "email": c.email,
        "whatsapp": c.whatsapp,
        "cidade": c.cidade,
        "estado": c.estado,
        "endereco": c.endereco,
        "cep": c.cep,
        "ativo": c.ativo,
        "criado_em": c.criado_em.isoformat() if c.criado_em else None,
        # PF
        "nome_completo": c.nome_completo,
        "cpf": c.cpf,
        "rg": c.rg,
        "data_nascimento": c.data_nascimento.isoformat() if c.data_nascimento else None,
        "estado_civil": c.estado_civil,
        "nacionalidade": c.nacionalidade,
        "profissao": c.profissao,
        # PJ
        "razao_social": c.razao_social,
        "cnpj": c.cnpj,
        "nome_fantasia": c.nome_fantasia,
        "inscricao_estadual": c.inscricao_estadual,
        "inscricao_municipal": c.inscricao_municipal,
        "representante_legal": c.representante_legal,
        "cpf_representante": c.cpf_representante,
        "cargo_representante": c.cargo_representante,
        "ramo_atividade": c.ramo_atividade,
        "observacoes_internas": c.observacoes_internas,
    }


@router.get("")
def listar(
    q: Optional[str] = Query(None),
    tipo: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_usuario_atual),
):
    qs = db.query(Cliente).filter(Cliente.ativo == True)
    if tipo:
        qs = qs.filter(Cliente.tipo_pessoa == tipo)
    if q:
        like = f"%{q}%"
        qs = qs.filter(or_(
            Cliente.nome_completo.ilike(like),
            Cliente.razao_social.ilike(like),
            Cliente.cpf.ilike(like),
            Cliente.cnpj.ilike(like),
            Cliente.email.ilike(like),
        ))
    return [_ser(c) for c in qs.order_by(Cliente.criado_em.desc()).limit(100).all()]


@router.get("/buscar")
def buscar(
    q: str = Query(..., min_length=2),
    db: Session = Depends(get_db),
    _=Depends(get_usuario_atual),
):
    """Busca rápida para o wizard de nova proposta."""
    like = f"%{q}%"
    clientes = db.query(Cliente).filter(
        Cliente.ativo == True,
        or_(
            Cliente.nome_completo.ilike(like),
            Cliente.razao_social.ilike(like),
            Cliente.cpf.ilike(like),
            Cliente.cnpj.ilike(like),
        )
    ).limit(10).all()
    return [{"id": str(c.id), "nome_display": c.nome_display,
             "documento_display": c.documento_display, "tipo_pessoa": c.tipo_pessoa} for c in clientes]


@router.get("/{cid}")
def buscar_por_id(cid: str, db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    c = db.query(Cliente).filter(Cliente.id == cid).first()
    if not c:
        raise HTTPException(404, "Cliente não encontrado")
    return _ser(c)


@router.post("", status_code=201)
def criar(body: ClienteIn, db: Session = Depends(get_db), _=Depends(requer_editor)):
    # Verificar duplicidade
    if body.tipo_pessoa == "pf" and body.cpf:
        existe = db.query(Cliente).filter(Cliente.cpf == body.cpf, Cliente.ativo == True).first()
        if existe:
            raise HTTPException(409, f"CPF já cadastrado para {existe.nome_display}")
    if body.tipo_pessoa == "pj" and body.cnpj:
        existe = db.query(Cliente).filter(Cliente.cnpj == body.cnpj, Cliente.ativo == True).first()
        if existe:
            raise HTTPException(409, f"CNPJ já cadastrado para {existe.nome_display}")

    c = Cliente(**body.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return _ser(c)


@router.put("/{cid}")
def atualizar(cid: str, body: ClienteIn, db: Session = Depends(get_db), _=Depends(requer_editor)):
    c = db.query(Cliente).filter(Cliente.id == cid).first()
    if not c:
        raise HTTPException(404, "Cliente não encontrado")
    for k, v in body.model_dump().items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return _ser(c)


@router.get("/{cid}/propostas")
def propostas_do_cliente(cid: str, db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    from models.proposta import Proposta
    c = db.query(Cliente).filter(Cliente.id == cid).first()
    if not c:
        raise HTTPException(404, "Cliente não encontrado")
    props = db.query(Proposta).filter(Proposta.cliente_id == cid).order_by(Proposta.criado_em.desc()).all()
    return [{"id": str(p.id), "numero": p.numero, "versao_atual": p.versao_atual,
             "status": p.status, "criado_em": p.criado_em.isoformat()} for p in props]
