from sqlalchemy import Column, String, Boolean, DateTime, Text, Integer, Numeric
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime, timezone
import uuid
from database.connection import Base


class CatalogoServico(Base):
    __tablename__ = "catalogo_servicos"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome           = Column(String(300), nullable=False)
    area_juridica  = Column(String(100), nullable=False)
    tipo_servico   = Column(String(20),  nullable=False)  # recorrente | especifico | ambos
    descricao_cliente   = Column(Text, nullable=True)
    descricao_interna   = Column(Text, nullable=True)
    escopo_incluido     = Column(Text, nullable=True)
    itens_nao_incluidos = Column(Text, nullable=True)
    documentos_necessarios = Column(Text, nullable=True)
    honorario_sugerido     = Column(Numeric(12, 2), nullable=True)
    percentual_exito_padrao = Column(Numeric(5, 2), default=30)
    template_proposta      = Column(Text, nullable=True)
    template_clausula      = Column(Text, nullable=True)
    template_procuracao    = Column(Text, nullable=True)
    tags   = Column(String(500), nullable=True)   # separadas por vírgula
    status = Column(String(10),  nullable=False, default="ativo")  # ativo | inativo
    ordem  = Column(Integer, default=0)
    criado_em     = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    atualizado_em = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
