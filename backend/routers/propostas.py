from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, text
from database.connection import get_db
from auth.roles import get_usuario_atual, requer_editor
from models.proposta import (
    Proposta, PropostaResponsavel, PropostaServico, PropostaPagamento,
    PropostaHonorarioExito, PropostaHonorarioRecorrente,
    PropostaLog, PropostaVersao, PropostaAceite,
    ContadorProposta, StatusProposta,
)
from models.responsavel import Responsavel
from models.cliente import Cliente
from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import date, datetime, timezone, timedelta
import uuid
import io

router = APIRouter(prefix="/api/propostas", tags=["propostas"])


# ── Schemas de entrada ────────────────────────────────────────────────────────

class ResponsavelRef(BaseModel):
    responsavel_id: str
    eh_principal: bool = False


class ServicoIn(BaseModel):
    catalogo_servico_id: Optional[str] = None
    nome_servico: str
    descricao: Optional[str] = None
    area_juridica: Optional[str] = None
    tipo_servico: Optional[str] = None
    ordem: int = 0


class PagamentoIn(BaseModel):
    numero_parcela: int
    descricao: Optional[str] = None
    valor: Decimal
    data_vencimento: Optional[date] = None
    forma_pagamento: Optional[str] = None
    observacao: Optional[str] = None


class HonorarioExitoIn(BaseModel):
    tem_exito: bool = True
    percentual: Decimal = Decimal("30")
    base_calculo: str = "proveito_economico"
    base_calculo_descricao: Optional[str] = None
    justificativa_interna: Optional[str] = None
    texto_personalizado: Optional[str] = None


class HonorarioRecorrenteIn(BaseModel):
    tem_recorrente: bool = False
    valor_mensal: Optional[Decimal] = None
    dia_vencimento: Optional[int] = None
    forma_pagamento: Optional[str] = None
    observacao: Optional[str] = None


class PropostaIn(BaseModel):
    cliente_id: str
    tipo_proposta: str = "especifico"
    area_juridica: Optional[str] = None
    data_reuniao: Optional[date] = None
    modalidade_reuniao: Optional[str] = None
    participantes_internos: Optional[str] = None
    participantes_cliente: Optional[str] = None
    resumo_demanda: Optional[str] = None
    escopo_servicos: Optional[str] = None
    itens_nao_incluidos: Optional[str] = None
    documentos_necessarios: Optional[str] = None
    observacoes_internas: Optional[str] = None
    observacoes_cliente: Optional[str] = None
    data_validade: Optional[date] = None
    responsaveis: List[ResponsavelRef] = []
    servicos: List[ServicoIn] = []
    pagamentos: List[PagamentoIn] = []
    honorario_exito: Optional[HonorarioExitoIn] = None
    honorario_recorrente: Optional[HonorarioRecorrenteIn] = None


class StatusUpdate(BaseModel):
    status: str
    observacao: Optional[str] = None


# ── Helpers ───────────────────────────────────────────────────────────────────

def _abrev_cliente(cliente) -> str:
    """Extrai abreviação do nome do cliente para o número da proposta."""
    import re
    if not cliente:
        return ""
    nome = (getattr(cliente, "nome_completo", None) or
            getattr(cliente, "razao_social", None) or
            getattr(cliente, "nome_fantasia", None) or "")
    if not nome:
        return ""
    # Remover palavras genéricas de PJ
    stopwords = {"LTDA", "LTDA.", "S.A.", "SA", "ME", "EPP", "EIRELI", "S/A",
                 "DE", "DO", "DA", "DOS", "DAS", "E", "EM", "SERVIÇOS", "COMERCIO"}
    palavras = [p for p in nome.upper().split() if p not in stopwords and len(p) > 1]
    if not palavras:
        return ""
    # Pegar primeira palavra significativa, max 10 chars, só alfanumérico
    abrev = re.sub(r"[^A-Z0-9]", "", palavras[0])[:10]
    return abrev if abrev else ""


def _proximo_numero(db: Session, ano: int, cliente=None) -> str:
    with db.begin_nested():
        contador = db.execute(
            select(ContadorProposta).where(ContadorProposta.ano == ano).with_for_update()
        ).scalar_one_or_none()
        if not contador:
            contador = ContadorProposta(ano=ano, ultimo_numero=0)
            db.add(contador)
            db.flush()
        contador.ultimo_numero += 1
        seq = f"{contador.ultimo_numero:03d}"
        abrev = _abrev_cliente(cliente)
        if abrev:
            return f"NHB-{abrev}-{ano}-{seq}"
        return f"NHB-{ano}-{seq}"


def _carregar_proposta(db: Session, pid: str) -> Proposta:
    p = db.query(Proposta).options(
        selectinload(Proposta.cliente),
        selectinload(Proposta.responsaveis).selectinload(PropostaResponsavel.responsavel),
        selectinload(Proposta.servicos),
        selectinload(Proposta.pagamentos),
        selectinload(Proposta.honorario_exito),
        selectinload(Proposta.honorario_recorrente),
        selectinload(Proposta.logs),
        selectinload(Proposta.versoes),
        selectinload(Proposta.aceite),
    ).filter(Proposta.id == pid).first()
    if not p:
        raise HTTPException(404, "Proposta não encontrada")
    return p


def _ser_proposta(p: Proposta, resumido: bool = False) -> dict:
    cliente = p.cliente
    resp_principal = None
    for pr in p.responsaveis:
        if pr.eh_principal:
            resp_principal = pr.responsavel.nome_curto or pr.responsavel.nome
            break

    base = {
        "id": str(p.id),
        "numero": p.numero,
        "versao_atual": p.versao_atual,
        "status": p.status,
        "tipo_proposta": p.tipo_proposta,
        "area_juridica": p.area_juridica,
        "data_reuniao": p.data_reuniao.isoformat() if p.data_reuniao else None,
        "data_validade": p.data_validade.isoformat() if p.data_validade else None,
        "criado_em": p.criado_em.isoformat() if p.criado_em else None,
        "atualizado_em": p.atualizado_em.isoformat() if p.atualizado_em else None,
        "enviado_em": p.enviado_em.isoformat() if p.enviado_em else None,
        "aceito_em": p.aceito_em.isoformat() if p.aceito_em else None,
        "cliente": {
            "id": str(cliente.id),
            "nome_display": cliente.nome_display,
            "documento_display": cliente.documento_display,
            "tipo_pessoa": cliente.tipo_pessoa,
            "email": cliente.email,
            "whatsapp": cliente.whatsapp,
            "cidade": cliente.cidade,
            "estado": cliente.estado,
        } if cliente else None,
        "responsavel_principal": resp_principal,
    }

    if resumido:
        total = sum(float(pg.valor) for pg in p.pagamentos)
        base["valor_total"] = total
        return base

    # Versão completa
    base.update({
        "modalidade_reuniao": p.modalidade_reuniao,
        "participantes_internos": p.participantes_internos,
        "participantes_cliente": p.participantes_cliente,
        "resumo_demanda": p.resumo_demanda,
        "escopo_servicos": p.escopo_servicos,
        "itens_nao_incluidos": p.itens_nao_incluidos,
        "documentos_necessarios": p.documentos_necessarios,
        "observacoes_internas": p.observacoes_internas,
        "observacoes_cliente": p.observacoes_cliente,
        "responsaveis": [
            {
                "id": str(pr.id),
                "responsavel_id": str(pr.responsavel_id),
                "nome": pr.responsavel.nome,
                "nome_curto": pr.responsavel.nome_curto,
                "oab": pr.responsavel.oab,
                "eh_principal": pr.eh_principal,
            }
            for pr in sorted(p.responsaveis, key=lambda x: (not x.eh_principal, x.responsavel.nome))
        ],
        "servicos": [
            {
                "id": str(s.id),
                "catalogo_servico_id": str(s.catalogo_servico_id) if s.catalogo_servico_id else None,
                "nome_servico": s.nome_servico,
                "descricao": s.descricao,
                "area_juridica": s.area_juridica,
                "tipo_servico": s.tipo_servico,
                "ordem": s.ordem,
            }
            for s in p.servicos
        ],
        "pagamentos": [
            {
                "id": str(pg.id),
                "numero_parcela": pg.numero_parcela,
                "descricao": pg.descricao,
                "valor": float(pg.valor),
                "data_vencimento": pg.data_vencimento.isoformat() if pg.data_vencimento else None,
                "forma_pagamento": pg.forma_pagamento,
                "observacao": pg.observacao,
            }
            for pg in p.pagamentos
        ],
        "honorario_exito": {
            "tem_exito": p.honorario_exito.tem_exito,
            "percentual": float(p.honorario_exito.percentual),
            "base_calculo": p.honorario_exito.base_calculo,
            "base_calculo_descricao": p.honorario_exito.base_calculo_descricao,
            "justificativa_interna": p.honorario_exito.justificativa_interna,
            "texto_personalizado": p.honorario_exito.texto_personalizado,
        } if p.honorario_exito else None,
        "honorario_recorrente": {
            "tem_recorrente": p.honorario_recorrente.tem_recorrente,
            "valor_mensal": float(p.honorario_recorrente.valor_mensal) if p.honorario_recorrente.valor_mensal else None,
            "dia_vencimento": p.honorario_recorrente.dia_vencimento,
            "forma_pagamento": p.honorario_recorrente.forma_pagamento,
            "observacao": p.honorario_recorrente.observacao,
        } if p.honorario_recorrente else None,
        "logs": [
            {
                "id": str(lg.id),
                "acao": lg.acao,
                "status_anterior": lg.status_anterior,
                "status_novo": lg.status_novo,
                "observacao": lg.observacao,
                "criado_em": lg.criado_em.isoformat() if lg.criado_em else None,
            }
            for lg in (p.logs or [])
        ],
        "versoes": [
            {
                "id": str(v.id),
                "versao": v.versao,
                "motivo": v.motivo,
                "criado_em": v.criado_em.isoformat() if v.criado_em else None,
            }
            for v in (p.versoes or [])
        ],
        "valor_total": sum(float(pg.valor) for pg in p.pagamentos),
    })
    return base


def _registrar_log(db, proposta_id, usuario_id, acao, status_ant=None, status_novo=None, obs=None):
    db.add(PropostaLog(
        proposta_id=proposta_id,
        usuario_id=usuario_id,
        acao=acao,
        status_anterior=status_ant,
        status_novo=status_novo,
        observacao=obs,
    ))


def _salvar_versao(db, proposta: Proposta, motivo: str, usuario_id):
    from sqlalchemy.orm import object_session
    snap = _ser_proposta(proposta)
    db.add(PropostaVersao(
        proposta_id=proposta.id,
        versao=proposta.versao_atual,
        snapshot=snap,
        motivo=motivo,
        criado_por=usuario_id,
    ))


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("")
def listar(
    status: Optional[str] = Query(None),
    cliente_id: Optional[str] = Query(None),
    responsavel_id: Optional[str] = Query(None),
    tipo: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_usuario_atual),
):
    qs = db.query(Proposta).options(
        selectinload(Proposta.cliente),
        selectinload(Proposta.responsaveis).selectinload(PropostaResponsavel.responsavel),
        selectinload(Proposta.pagamentos),
    )
    if status:
        qs = qs.filter(Proposta.status == status)
    if cliente_id:
        qs = qs.filter(Proposta.cliente_id == cliente_id)
    if tipo:
        qs = qs.filter(Proposta.tipo_proposta == tipo)
    if responsavel_id:
        qs = qs.join(PropostaResponsavel).filter(PropostaResponsavel.responsavel_id == responsavel_id)
    if q:
        qs = qs.join(Cliente).filter(
            Cliente.nome_completo.ilike(f"%{q}%") |
            Cliente.razao_social.ilike(f"%{q}%") |
            Proposta.numero.ilike(f"%{q}%")
        )
    props = qs.order_by(Proposta.criado_em.desc()).limit(200).all()
    return [_ser_proposta(p, resumido=True) for p in props]


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    from sqlalchemy import func
    from datetime import date, timedelta

    hoje = date.today()
    em_3_dias = hoje + timedelta(days=3)

    # Contagem por status
    por_status_raw = db.query(Proposta.status, func.count(Proposta.id)).group_by(Proposta.status).all()
    por_status = {s: n for s, n in por_status_raw}
    total = sum(por_status.values())

    # Valor total em pipeline (propostas ativas, excluindo canceladas/arquivadas/recusadas)
    status_ativos = ["rascunho", "em_revisao", "aprovada", "enviada_cliente",
                     "visualizada", "adequacao_solicitada", "adequada_reenviada"]
    from models.proposta import PropostaPagamento
    valor_pipeline = db.query(func.sum(PropostaPagamento.valor)).join(
        Proposta, PropostaPagamento.proposta_id == Proposta.id
    ).filter(Proposta.status.in_(status_ativos)).scalar() or 0

    # Valor aceito (contratos fechados)
    valor_aceito = db.query(func.sum(PropostaPagamento.valor)).join(
        Proposta, PropostaPagamento.proposta_id == Proposta.id
    ).filter(Proposta.status == "aceita").scalar() or 0

    # Taxa de conversão: aceitas / (aceitas + recusadas)
    aceitas = por_status.get("aceita", 0)
    recusadas = por_status.get("recusada", 0)
    total_decididas = aceitas + recusadas
    taxa_conversao = round((aceitas / total_decididas * 100) if total_decididas > 0 else 0, 1)

    # Propostas vencendo em 3 dias (e não arquivadas/canceladas/aceitas)
    status_excluir = ["aceita", "cancelada", "arquivada", "recusada"]
    vencendo = db.query(func.count(Proposta.id)).filter(
        Proposta.data_validade <= em_3_dias,
        Proposta.data_validade >= hoje,
        Proposta.status.notin_(status_excluir),
    ).scalar() or 0

    # Propostas já expiradas (vencidas e não fechadas)
    expiradas = db.query(func.count(Proposta.id)).filter(
        Proposta.data_validade < hoje,
        Proposta.status.notin_(status_excluir),
    ).scalar() or 0

    # Últimas 5 propostas criadas (recentes)
    recentes = db.query(Proposta).options(
        selectinload(Proposta.cliente),
    ).filter(
        Proposta.status.notin_(["arquivada", "cancelada"])
    ).order_by(Proposta.criado_em.desc()).limit(5).all()

    # Propostas por responsável (top 4)
    por_responsavel = db.query(
        PropostaResponsavel.responsavel_id,
        func.count(PropostaResponsavel.id)
    ).filter(PropostaResponsavel.eh_principal == True).group_by(
        PropostaResponsavel.responsavel_id
    ).order_by(func.count(PropostaResponsavel.id).desc()).limit(4).all()

    from models.responsavel import Responsavel
    responsavel_ids = [str(rid) for rid, _ in por_responsavel]
    responsaveis_map = {
        str(r.id): r.nome_curto or r.nome
        for r in db.query(Responsavel).filter(Responsavel.id.in_(responsavel_ids)).all()
    }

    return {
        "total": total,
        "por_status": por_status,
        "valor_pipeline": float(valor_pipeline),
        "valor_aceito": float(valor_aceito),
        "taxa_conversao": taxa_conversao,
        "vencendo_em_3_dias": vencendo,
        "expiradas": expiradas,
        "recentes": [
            {
                "id": str(p.id),
                "numero": p.numero,
                "status": p.status,
                "cliente": p.cliente.nome_display if p.cliente else "—",
                "criado_em": p.criado_em.isoformat() if p.criado_em else None,
            }
            for p in recentes
        ],
        "por_responsavel": [
            {"nome": responsaveis_map.get(str(rid), "—"), "total": cnt}
            for rid, cnt in por_responsavel
        ],
        # Métricas de conversão detalhadas
        "conversao": {
            "aceitas":   por_status.get("aceita", 0),
            "recusadas": por_status.get("recusada", 0),
            "canceladas": por_status.get("cancelada", 0),
            "arquivadas": por_status.get("arquivada", 0),
            "em_andamento": sum(
                por_status.get(s, 0) for s in
                ["rascunho","em_revisao","aprovada","enviada_cliente",
                 "visualizada","adequacao_solicitada","adequada_reenviada"]
            ),
            "taxa_fechamento": taxa_conversao,
            # Propostas que precisaram de revisão (versao_atual > 1)
            "com_revisao": db.query(func.count(Proposta.id)).filter(
                Proposta.versao_atual > 1
            ).scalar() or 0,
            "total_decididas": aceitas + recusadas + por_status.get("cancelada", 0),
        },
    }


@router.post("", status_code=201)
def criar(body: PropostaIn, db: Session = Depends(get_db), usuario=Depends(requer_editor)):
    ano = datetime.now().year
    # Buscar cliente para incluir abreviação no número
    from models.cliente import Cliente as ClienteModel
    cliente_obj = db.query(ClienteModel).filter(ClienteModel.id == body.cliente_id).first()
    numero = _proximo_numero(db, ano, cliente_obj)
    validade = body.data_validade or (date.today() + timedelta(days=5))

    p = Proposta(
        numero=numero,
        versao_atual=1,
        cliente_id=body.cliente_id,
        tipo_proposta=body.tipo_proposta,
        area_juridica=body.area_juridica,
        data_reuniao=body.data_reuniao,
        modalidade_reuniao=body.modalidade_reuniao,
        participantes_internos=body.participantes_internos,
        participantes_cliente=body.participantes_cliente,
        resumo_demanda=body.resumo_demanda,
        escopo_servicos=body.escopo_servicos,
        itens_nao_incluidos=body.itens_nao_incluidos,
        documentos_necessarios=body.documentos_necessarios,
        observacoes_internas=body.observacoes_internas,
        observacoes_cliente=body.observacoes_cliente,
        data_validade=validade,
        status=StatusProposta.rascunho,
        criado_por=usuario.id,
    )
    db.add(p)
    db.flush()

    # Responsáveis
    for r in body.responsaveis:
        pr = PropostaResponsavel(proposta_id=p.id, responsavel_id=r.responsavel_id, eh_principal=r.eh_principal)
        db.add(pr)
        if r.eh_principal:
            p.responsavel_principal_id = r.responsavel_id

    # Serviços
    for s in body.servicos:
        db.add(PropostaServico(proposta_id=p.id, **s.model_dump()))

    # Pagamentos
    for pg in body.pagamentos:
        db.add(PropostaPagamento(proposta_id=p.id, **pg.model_dump()))

    # Honorário de êxito
    if body.honorario_exito:
        db.add(PropostaHonorarioExito(proposta_id=p.id, **body.honorario_exito.model_dump()))

    if body.honorario_recorrente:
        db.add(PropostaHonorarioRecorrente(proposta_id=p.id, **body.honorario_recorrente.model_dump()))

    _registrar_log(db, p.id, usuario.id, "criou_proposta", status_novo=StatusProposta.rascunho)
    db.commit()
    db.refresh(p)
    return _ser_proposta(_carregar_proposta(db, str(p.id)))


@router.get("/{pid}")
def buscar(pid: str, db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    return _ser_proposta(_carregar_proposta(db, pid))


@router.put("/{pid}")
def atualizar(pid: str, body: PropostaIn, db: Session = Depends(get_db), usuario=Depends(requer_editor)):
    p = _carregar_proposta(db, pid)

    # Propostas aceitas não podem ser editadas
    if p.status == StatusProposta.aceita:
        raise HTTPException(400, "Proposta aceita não pode ser editada. Crie uma nova versão.")

    # Salvar snapshot da versão atual antes de editar
    _salvar_versao(db, p, "Edição manual", usuario.id)

    # Atualizar campos principais
    campos = [
        "tipo_proposta", "area_juridica", "data_reuniao", "modalidade_reuniao",
        "participantes_internos", "participantes_cliente", "resumo_demanda",
        "escopo_servicos", "itens_nao_incluidos", "documentos_necessarios",
        "observacoes_internas", "observacoes_cliente", "data_validade",
    ]
    for campo in campos:
        val = getattr(body, campo, None)
        if val is not None:
            setattr(p, campo, val)
    p.atualizado_por = usuario.id

    # Recriar responsáveis
    db.query(PropostaResponsavel).filter(PropostaResponsavel.proposta_id == p.id).delete()
    for r in body.responsaveis:
        db.add(PropostaResponsavel(proposta_id=p.id, responsavel_id=r.responsavel_id, eh_principal=r.eh_principal))
        if r.eh_principal:
            p.responsavel_principal_id = r.responsavel_id

    # Recriar serviços
    db.query(PropostaServico).filter(PropostaServico.proposta_id == p.id).delete()
    for s in body.servicos:
        db.add(PropostaServico(proposta_id=p.id, **s.model_dump()))

    # Recriar pagamentos
    db.query(PropostaPagamento).filter(PropostaPagamento.proposta_id == p.id).delete()
    for pg in body.pagamentos:
        db.add(PropostaPagamento(proposta_id=p.id, **pg.model_dump()))

    # Honorário de êxito
    if body.honorario_exito:
        exito = db.query(PropostaHonorarioExito).filter(PropostaHonorarioExito.proposta_id == p.id).first()
        if exito:
            for k, v in body.honorario_exito.model_dump().items():
                setattr(exito, k, v)
        else:
            db.add(PropostaHonorarioExito(proposta_id=p.id, **body.honorario_exito.model_dump()))

    _registrar_log(db, p.id, usuario.id, "editou_proposta")
    db.commit()
    return _ser_proposta(_carregar_proposta(db, pid))


@router.patch("/{pid}/status")
def mudar_status(pid: str, body: StatusUpdate, db: Session = Depends(get_db), usuario=Depends(requer_editor)):
    from models.proposta import StatusProposta
    if body.status not in StatusProposta.TODOS:
        raise HTTPException(400, f"Status inválido: {body.status}")
    p = db.query(Proposta).filter(Proposta.id == pid).first()
    if not p:
        raise HTTPException(404, "Proposta não encontrada")
    status_ant = p.status
    p.status = body.status
    if body.status == StatusProposta.enviada_cliente:
        p.enviado_em = datetime.now(timezone.utc)
    if body.status == StatusProposta.aceita:
        p.aceito_em = datetime.now(timezone.utc)
    p.atualizado_por = usuario.id
    _registrar_log(db, p.id, usuario.id, "mudou_status",
                   status_ant=status_ant, status_novo=body.status, obs=body.observacao)
    db.commit()
    return {"ok": True, "status": p.status}


@router.post("/{pid}/nova-versao")
def nova_versao(pid: str, db: Session = Depends(get_db), usuario=Depends(requer_editor)):
    """Incrementa o número de versão da proposta (após envio ao cliente)."""
    p = db.query(Proposta).filter(Proposta.id == pid).first()
    if not p:
        raise HTTPException(404, "Proposta não encontrada")
    _salvar_versao(db, _carregar_proposta(db, pid), f"Nova versão criada (v{p.versao_atual + 1})", usuario.id)
    p.versao_atual += 1
    p.status = StatusProposta.rascunho
    p.data_validade = date.today() + timedelta(days=5)
    p.atualizado_por = usuario.id
    _registrar_log(db, p.id, usuario.id, "nova_versao", status_novo=StatusProposta.rascunho)
    db.commit()
    return {"ok": True, "versao_atual": p.versao_atual}


@router.get("/{pid}/pdf")
def gerar_pdf(pid: str, db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    from documents.pdf_proposta import gerar_pdf_proposta
    p = _carregar_proposta(db, pid)
    data = _ser_proposta(p)
    pdf_bytes = gerar_pdf_proposta(data)
    nome_arquivo = f"Proposta_{p.numero}_V{p.versao_atual}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{nome_arquivo}"'},
    )


@router.get("/{pid}/historico")
def historico(pid: str, db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    p = db.query(Proposta).filter(Proposta.id == pid).first()
    if not p:
        raise HTTPException(404, "Proposta não encontrada")
    logs = db.query(PropostaLog).filter(PropostaLog.proposta_id == pid).order_by(PropostaLog.criado_em.desc()).all()
    versoes = db.query(PropostaVersao).filter(PropostaVersao.proposta_id == pid).order_by(PropostaVersao.versao.desc()).all()
    return {
        "logs": [
            {
                "id": str(lg.id),
                "acao": lg.acao,
                "status_anterior": lg.status_anterior,
                "status_novo": lg.status_novo,
                "observacao": lg.observacao,
                "criado_em": lg.criado_em.isoformat() if lg.criado_em else None,
            }
            for lg in logs
        ],
        "versoes": [
            {
                "versao": v.versao,
                "motivo": v.motivo,
                "criado_em": v.criado_em.isoformat() if v.criado_em else None,
            }
            for v in versoes
        ],
    }


@router.post("/{pid}/gerar-link-aceite")
def gerar_link_aceite(pid: str, db: Session = Depends(get_db), usuario=Depends(requer_editor)):
    from app.config import get_settings
    p = db.query(Proposta).filter(Proposta.id == pid).first()
    if not p:
        raise HTTPException(404, "Proposta não encontrada")
    if p.status not in (StatusProposta.enviada_cliente, StatusProposta.adequada_reenviada):
        raise HTTPException(400, "A proposta precisa estar enviada ao cliente para gerar link de aceite.")

    # Apagar aceite anterior se expirado
    aceite = db.query(PropostaAceite).filter(PropostaAceite.proposta_id == pid).first()
    if aceite:
        db.delete(aceite)
        db.flush()

    token = uuid.uuid4()
    expira = datetime.now(timezone.utc) + timedelta(days=7)
    aceite = PropostaAceite(
        proposta_id=p.id,
        token=token,
        token_expira_em=expira,
        status="pendente",
    )
    db.add(aceite)
    db.commit()

    settings = get_settings()
    link = f"{settings.frontend_url}/aceite/{token}"
    return {"link": link, "token": str(token), "expira_em": expira.isoformat()}


@router.get("/{pid}/mensagem-whatsapp")
def mensagem_whatsapp(pid: str, db: Session = Depends(get_db), _=Depends(get_usuario_atual)):
    """Gera texto formatado para envio via WhatsApp."""
    from models.proposta import Proposta
    from urllib.parse import quote

    p = db.query(Proposta).options(
        selectinload(Proposta.cliente),
        selectinload(Proposta.responsaveis).selectinload(PropostaResponsavel.responsavel),
        selectinload(Proposta.servicos),
    ).filter(Proposta.id == pid).first()
    if not p:
        raise HTTPException(404, "Proposta não encontrada")

    cliente = p.cliente
    responsaveis = [pr.responsavel for pr in p.responsaveis]
    resp_principal = next((r for r in responsaveis if any(pr.eh_principal for pr in p.responsaveis if pr.responsavel_id == r.id)), None)
    resp_nome = resp_principal.nome_curto if resp_principal else BRAND.get("nome", "")
    servicos_lista = ", ".join(s.nome_servico for s in p.servicos[:3])

    from app.config import get_settings
    settings = get_settings()

    mensagem = (
        f"Prezado(a) {cliente.nome_display if cliente else ''},\n\n"
        f"Conforme nossa reunião, segue a Proposta de Honorários e Prestação de Serviços Jurídicos "
        f"do escritório *N.H. Brandão Advocacia*.\n\n"
        f"📋 *Proposta:* {p.numero} — Versão {p.versao_atual}\n"
        f"⚖️ *Serviços:* {servicos_lista}\n"
        f"👤 *Responsável:* {resp_nome}\n\n"
        f"Ficamos à disposição para quaisquer esclarecimentos.\n\n"
        f"_N.H. Brandão Advocacia_\n"
        f"{BRAND.get('homepage', 'www.nhbadvocacia.com.br')}"
    )
    whatsapp = cliente.whatsapp.replace(" ", "").replace("-", "").replace("(","").replace(")","") if cliente and cliente.whatsapp else ""
    if whatsapp and not whatsapp.startswith("+"):
        whatsapp = "55" + whatsapp

    url = f"https://wa.me/{whatsapp}?text={quote(mensagem)}" if whatsapp else None
    return {
        "mensagem": mensagem,
        "whatsapp": whatsapp,
        "url_whatsapp": url,
        "email": cliente.email if cliente else None,
        "assunto_email": f"Proposta de Honorários — {p.numero} — N.H. Brandão Advocacia",
    }


# Import BRAND para usar nos endpoints acima
from documents.brand_config import BRAND


@router.get("/{pid}/procuracao")
def gerar_procuracao(
    pid: str,
    advogados: str = "nelson",  # IDs separados por vírgula: nelson,joao,diego,amanda
    db: Session = Depends(get_db),
    _=Depends(get_usuario_atual),
):
    """Gera a procuração em PDF para a proposta."""
    from documents.procuracao import gerar_procuracao_pdf

    p = _carregar_proposta(db, pid)
    data = _ser_proposta(p)

    advogados_ids = [a.strip() for a in advogados.split(",") if a.strip()]
    pdf_bytes = gerar_procuracao_pdf(data, advogados_ids)

    nome = f"Procuracao_{p.numero}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{nome}"'},
    )


@router.get("/{pid}/contrato")
def gerar_contrato(
    pid: str,
    servicos: str = None,   # IDs separados por vírgula (opcional)
    db: Session = Depends(get_db),
    _=Depends(get_usuario_atual),
):
    """Gera o contrato de honorários em PDF para a proposta."""
    from documents.contrato import gerar_contrato_pdf

    p = _carregar_proposta(db, pid)
    data = _ser_proposta(p)

    servicos_ids = servicos.split(",") if servicos else None
    pdf_bytes = gerar_contrato_pdf(data, servicos_ids)

    nome = f"Contrato_{p.numero}_V{p.versao_atual}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{nome}"'},
    )
