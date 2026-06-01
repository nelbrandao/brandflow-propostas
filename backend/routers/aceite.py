"""Rota pública para aceite de proposta pelo cliente (sem autenticação JWT)."""
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session, selectinload
from database.connection import get_db
from models.proposta import PropostaAceite, Proposta, PropostaResponsavel, StatusProposta, PropostaLog
from datetime import datetime, timezone
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/aceite", tags=["aceite"])


class AceiteIn(BaseModel):
    nome_aceitante: str
    cpf_cnpj_aceitante: Optional[str] = None
    confirmacao: bool  # checkbox de ciência


@router.get("/{token}")
def consultar_aceite(token: str, db: Session = Depends(get_db)):
    """Retorna dados da proposta para exibição na tela de aceite."""
    aceite = db.query(PropostaAceite).filter(
        PropostaAceite.token == token
    ).first()

    if not aceite:
        raise HTTPException(404, "Link inválido ou expirado.")

    if aceite.status == "aceito":
        raise HTTPException(409, "Esta proposta já foi aceita.")

    if datetime.now(timezone.utc) > aceite.token_expira_em:
        aceite.status = "expirado"
        db.commit()
        raise HTTPException(410, "Este link expirou. Solicite um novo link ao escritório.")

    p = db.query(Proposta).options(
        selectinload(Proposta.cliente),
        selectinload(Proposta.responsaveis).selectinload(PropostaResponsavel.responsavel),
        selectinload(Proposta.servicos),
        selectinload(Proposta.pagamentos),
        selectinload(Proposta.honorario_exito),
    ).filter(Proposta.id == aceite.proposta_id).first()

    if not p:
        raise HTTPException(404, "Proposta não encontrada.")

    return {
        "proposta": {
            "numero": p.numero,
            "versao_atual": p.versao_atual,
            "data_validade": p.data_validade.isoformat() if p.data_validade else None,
            "cliente_nome": p.cliente.nome_display if p.cliente else "—",
            "area_juridica": p.area_juridica,
            "resumo_demanda": p.resumo_demanda,
            "responsaveis": [
                {"nome": pr.responsavel.nome, "oab": pr.responsavel.oab, "eh_principal": pr.eh_principal}
                for pr in p.responsaveis
            ],
            "servicos": [
                {"nome_servico": s.nome_servico, "descricao": s.descricao}
                for s in p.servicos
            ],
            "pagamentos": [
                {
                    "numero_parcela": pg.numero_parcela,
                    "descricao": pg.descricao,
                    "valor": float(pg.valor),
                    "data_vencimento": pg.data_vencimento.isoformat() if pg.data_vencimento else None,
                    "forma_pagamento": pg.forma_pagamento,
                }
                for pg in p.pagamentos
            ],
            "honorario_exito": {
                "tem_exito": p.honorario_exito.tem_exito,
                "percentual": float(p.honorario_exito.percentual),
                "texto_personalizado": p.honorario_exito.texto_personalizado,
            } if p.honorario_exito else None,
            "observacoes_cliente": p.observacoes_cliente,
        },
        "expira_em": aceite.token_expira_em.isoformat(),
    }


@router.post("/{token}")
def registrar_aceite(token: str, body: AceiteIn, request: Request, db: Session = Depends(get_db)):
    if not body.confirmacao:
        raise HTTPException(400, "É necessário confirmar a ciência das condições para aceitar a proposta.")

    aceite = db.query(PropostaAceite).filter(PropostaAceite.token == token).first()
    if not aceite:
        raise HTTPException(404, "Link inválido.")
    if aceite.status == "aceito":
        raise HTTPException(409, "Proposta já aceita.")
    if datetime.now(timezone.utc) > aceite.token_expira_em:
        aceite.status = "expirado"
        db.commit()
        raise HTTPException(410, "Link expirado.")

    p = db.query(Proposta).filter(Proposta.id == aceite.proposta_id).first()
    if not p:
        raise HTTPException(404, "Proposta não encontrada.")

    agora = datetime.now(timezone.utc)
    aceite.status = "aceito"
    aceite.ip = request.client.host if request.client else None
    aceite.user_agent = request.headers.get("user-agent")
    aceite.nome_aceitante = body.nome_aceitante
    aceite.cpf_cnpj_aceitante = body.cpf_cnpj_aceitante
    aceite.aceito_em = agora

    status_ant = p.status
    p.status = StatusProposta.aceita
    p.aceito_em = agora

    db.add(PropostaLog(
        proposta_id=p.id,
        usuario_id=None,
        acao="aceite_cliente",
        status_anterior=status_ant,
        status_novo=StatusProposta.aceita,
        observacao=f"Aceite registrado por {body.nome_aceitante} via link seguro.",
        dados_extras={
            "ip": aceite.ip,
            "nome_aceitante": body.nome_aceitante,
            "cpf_cnpj": body.cpf_cnpj_aceitante,
        },
    ))

    db.commit()
    return {
        "ok": True,
        "mensagem": "Proposta aceita com sucesso. O escritório será notificado.",
        "aceito_em": agora.isoformat(),
    }
