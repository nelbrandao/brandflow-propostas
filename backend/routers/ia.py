from fastapi import APIRouter, Depends, HTTPException
from auth.roles import get_usuario_atual
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/ia", tags=["ia"])


class GerarPropostaInput(BaseModel):
    area_juridica: str
    servico_descricao: str
    tipo_pessoa: Optional[str] = "pj"
    tipo_proposta: Optional[str] = "especifico"
    contexto_extra: Optional[str] = ""


@router.post("/gerar-proposta")
def gerar_proposta_ia(body: GerarPropostaInput, _=Depends(get_usuario_atual)):
    """
    Gera textos profissionais para proposta usando Claude.
    Recebe contexto básico e retorna todos os campos de texto prontos para uso.
    """
    from services.ia_service import gerar_textos_proposta
    try:
        resultado = gerar_textos_proposta(
            area_juridica=body.area_juridica,
            servico_descricao=body.servico_descricao,
            tipo_pessoa=body.tipo_pessoa or "pj",
            tipo_proposta=body.tipo_proposta or "especifico",
            contexto_extra=body.contexto_extra or "",
        )
        return resultado
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail="Erro ao gerar proposta com IA. Verifique a chave da API e tente novamente."
        )
