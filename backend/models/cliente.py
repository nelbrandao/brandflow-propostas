from sqlalchemy import Column, String, Boolean, DateTime, Date, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid
from database.connection import Base


class Cliente(Base):
    """Clientes do BrandFlow Propostas — PF e PJ unificados."""
    __tablename__ = "clientes_propostas"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tipo_pessoa = Column(String(2), nullable=False)  # pf | pj

    # Campos comuns
    email    = Column(String(200), nullable=True)
    whatsapp = Column(String(30),  nullable=True)
    endereco = Column(String(300), nullable=True)
    cidade   = Column(String(100), nullable=True)
    estado   = Column(String(2),   nullable=True)
    cep      = Column(String(10),  nullable=True)
    observacoes_internas = Column(Text, nullable=True)
    ativo     = Column(Boolean, default=True)
    criado_em = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    atualizado_em = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Pessoa Física
    nome_completo  = Column(String(300), nullable=True)
    cpf            = Column(String(14),  nullable=True, index=True)
    rg             = Column(String(30),  nullable=True)
    data_nascimento = Column(Date,       nullable=True)
    estado_civil   = Column(String(30),  nullable=True)
    nacionalidade  = Column(String(50),  nullable=True)
    profissao      = Column(String(100), nullable=True)

    # Pessoa Jurídica
    razao_social        = Column(String(300), nullable=True)
    cnpj                = Column(String(18),  nullable=True, index=True)
    nome_fantasia       = Column(String(300), nullable=True)
    inscricao_estadual  = Column(String(30),  nullable=True)
    inscricao_municipal = Column(String(30),  nullable=True)
    representante_legal = Column(String(300), nullable=True)
    cpf_representante   = Column(String(14),  nullable=True)
    cargo_representante = Column(String(100), nullable=True)
    ramo_atividade      = Column(String(150), nullable=True)

    propostas = relationship("Proposta", back_populates="cliente", lazy="select")

    @property
    def nome_display(self) -> str:
        if self.tipo_pessoa == "pf":
            return self.nome_completo or ""
        return self.razao_social or ""

    @property
    def documento_display(self) -> str:
        if self.tipo_pessoa == "pf":
            return f"CPF: {self.cpf}" if self.cpf else ""
        return f"CNPJ: {self.cnpj}" if self.cnpj else ""
