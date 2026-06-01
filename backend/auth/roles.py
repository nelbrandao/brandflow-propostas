from fastapi import HTTPException, status, Depends
from models.usuario import PerfilAcesso
from auth.jwt import verificar_token
from database.connection import get_db
from sqlalchemy.orm import Session
from auth.users import buscar_usuario_por_email

P = PerfilAcesso


def get_usuario_atual(token: dict = Depends(verificar_token), db: Session = Depends(get_db)):
    email = token.get("sub")
    usuario = buscar_usuario_por_email(db, email)
    if not usuario or not usuario.ativo:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuário não encontrado ou inativo")
    return usuario


def exigir_perfil(*perfis: str):
    def verificar(usuario=Depends(get_usuario_atual)):
        if usuario.perfil not in perfis:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acesso negado. Perfil necessário: {list(perfis)}"
            )
        return usuario
    return verificar


requer_admin   = exigir_perfil(P.admin)
requer_senior  = exigir_perfil(P.admin, P.adv_senior)
requer_editor  = exigir_perfil(P.admin, P.adv_senior, P.advogado, P.atendimento)
requer_qualquer = exigir_perfil(P.admin, P.adv_senior, P.advogado, P.atendimento, P.financeiro, P.leitura)


def pode_ver_valores(usuario) -> bool:
    return usuario.perfil in (P.admin, P.adv_senior, P.financeiro)


PERFIL_LABELS = {
    P.admin:       "Administrador",
    P.adv_senior:  "Adv. Sênior",
    P.advogado:    "Advogado",
    P.atendimento: "Atendimento",
    P.financeiro:  "Financeiro",
    P.leitura:     "Leitura",
}
