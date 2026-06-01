from sqlalchemy import Column, String, Boolean, DateTime
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime, timezone
import uuid
from database.connection import Base


class PerfilAcesso:
    admin      = "admin"         # acesso total
    adv_senior = "adv_senior"    # tudo exceto excluir admin
    advogado   = "advogado"      # cria e edita propostas
    atendimento = "atendimento"  # cria propostas, não vê honorários
    financeiro  = "financeiro"   # vê valores e relatórios
    leitura     = "leitura"      # somente visualização

    TODOS = [admin, adv_senior, advogado, atendimento, financeiro, leitura]


class Usuario(Base):
    __tablename__ = "usuarios"

    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome          = Column(String(200), nullable=False)
    email         = Column(String(200), unique=True, nullable=False, index=True)
    senha_hash    = Column(String(255), nullable=False)
    perfil        = Column(String(30), nullable=False, default=PerfilAcesso.advogado)
    ativo         = Column(Boolean, default=True)
    criado_em     = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    ultimo_acesso = Column(DateTime(timezone=True), nullable=True)
