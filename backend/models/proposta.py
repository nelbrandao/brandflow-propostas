from sqlalchemy import Column, String, Boolean, DateTime, Date, Text, Integer, Numeric, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid
from database.connection import Base


class StatusProposta:
    rascunho             = "rascunho"
    em_revisao           = "em_revisao"
    aprovada             = "aprovada"
    enviada_cliente      = "enviada_cliente"
    visualizada          = "visualizada"
    aceita               = "aceita"
    adequacao_solicitada = "adequacao_solicitada"
    adequada_reenviada   = "adequada_reenviada"
    recusada             = "recusada"
    cancelada            = "cancelada"
    arquivada            = "arquivada"

    TODOS = [
        rascunho, em_revisao, aprovada, enviada_cliente, visualizada,
        aceita, adequacao_solicitada, adequada_reenviada, recusada, cancelada, arquivada
    ]


class TipoProposta:
    especifico  = "especifico"
    empresarial = "empresarial"


class ModalidadeReuniao:
    presencial      = "presencial"
    telefone        = "telefone"
    whatsapp        = "whatsapp"
    videoconferencia = "videoconferencia"
    email           = "email"
    outro           = "outro"


class FormaPagamento:
    pix          = "pix"
    boleto       = "boleto"
    cartao       = "cartao"
    transferencia = "transferencia"
    outro        = "outro"


class BaseCalculoExito:
    valor_recebido    = "valor_recebido"
    economia_obtida   = "economia_obtida"
    reducao_divida    = "reducao_divida"
    proveito_economico = "proveito_economico"
    valor_compensado  = "valor_compensado"
    valor_recuperado  = "valor_recuperado"
    valor_condenacao  = "valor_condenacao"
    valor_acordo      = "valor_acordo"
    outro             = "outro"


class Proposta(Base):
    __tablename__ = "propostas"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    numero       = Column(String(30), unique=True, nullable=False, index=True)  # NHB-2026-001
    versao_atual = Column(Integer, default=1)

    cliente_id   = Column(UUID(as_uuid=True), ForeignKey("clientes_propostas.id"), nullable=False)

    # Dados da reunião
    data_reuniao           = Column(Date,        nullable=True)
    modalidade_reuniao     = Column(String(30),  nullable=True)
    participantes_internos = Column(String(500), nullable=True)
    participantes_cliente  = Column(String(500), nullable=True)

    # Proposta
    tipo_proposta          = Column(String(20),  nullable=False, default=TipoProposta.especifico)
    area_juridica          = Column(String(100), nullable=True)
    resumo_demanda         = Column(Text,        nullable=True)
    escopo_servicos        = Column(Text,        nullable=True)
    itens_nao_incluidos    = Column(Text,        nullable=True)
    documentos_necessarios = Column(Text,        nullable=True)
    observacoes_internas   = Column(Text,        nullable=True)
    observacoes_cliente    = Column(Text,        nullable=True)
    data_validade          = Column(Date,        nullable=True)

    status = Column(String(30), nullable=False, default=StatusProposta.rascunho, index=True)

    # Responsável principal
    responsavel_principal_id = Column(UUID(as_uuid=True), ForeignKey("responsaveis.id"), nullable=True)

    # Rastreamento
    criado_por    = Column(UUID(as_uuid=True), ForeignKey("usuarios.id"), nullable=True)
    atualizado_por = Column(UUID(as_uuid=True), ForeignKey("usuarios.id"), nullable=True)
    criado_em     = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    atualizado_em = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    enviado_em    = Column(DateTime(timezone=True), nullable=True)
    aceito_em     = Column(DateTime(timezone=True), nullable=True)

    # Relacionamentos
    cliente              = relationship("Cliente", back_populates="propostas")
    responsavel_principal = relationship("Responsavel", foreign_keys=[responsavel_principal_id])
    criador              = relationship("Usuario", foreign_keys=[criado_por])
    responsaveis         = relationship("PropostaResponsavel", back_populates="proposta", cascade="all, delete-orphan")
    servicos             = relationship("PropostaServico",     back_populates="proposta", cascade="all, delete-orphan", order_by="PropostaServico.ordem")
    pagamentos           = relationship("PropostaPagamento",   back_populates="proposta", cascade="all, delete-orphan", order_by="PropostaPagamento.numero_parcela")
    honorario_exito      = relationship("PropostaHonorarioExito", back_populates="proposta", uselist=False, cascade="all, delete-orphan")
    honorario_recorrente = relationship("PropostaHonorarioRecorrente", back_populates="proposta", uselist=False, cascade="all, delete-orphan")
    logs                 = relationship("PropostaLog",    back_populates="proposta", cascade="all, delete-orphan", order_by="PropostaLog.criado_em.desc()")
    versoes              = relationship("PropostaVersao", back_populates="proposta", cascade="all, delete-orphan", order_by="PropostaVersao.versao.desc()")
    aceite               = relationship("PropostaAceite", back_populates="proposta", uselist=False, cascade="all, delete-orphan")


class PropostaResponsavel(Base):
    __tablename__ = "proposta_responsaveis"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id    = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), nullable=False)
    responsavel_id = Column(UUID(as_uuid=True), ForeignKey("responsaveis.id"), nullable=False)
    eh_principal   = Column(Boolean, default=False)
    criado_em      = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    proposta    = relationship("Proposta",    back_populates="responsaveis")
    responsavel = relationship("Responsavel")


class PropostaServico(Base):
    __tablename__ = "proposta_servicos"

    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id         = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), nullable=False)
    catalogo_servico_id = Column(UUID(as_uuid=True), ForeignKey("catalogo_servicos.id"), nullable=True)
    nome_servico        = Column(String(300), nullable=False)
    descricao           = Column(Text,        nullable=True)
    area_juridica       = Column(String(100), nullable=True)
    tipo_servico        = Column(String(20),  nullable=True)  # recorrente | especifico
    ordem               = Column(Integer, default=0)
    criado_em           = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    proposta         = relationship("Proposta",         back_populates="servicos")
    catalogo_servico = relationship("CatalogoServico",  foreign_keys=[catalogo_servico_id])


class PropostaPagamento(Base):
    __tablename__ = "proposta_pagamentos"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id     = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), nullable=False)
    numero_parcela  = Column(Integer, nullable=False)
    descricao       = Column(String(100), nullable=True)   # "Entrada", "1ª parcela", etc.
    valor           = Column(Numeric(12, 2), nullable=False)
    data_vencimento = Column(Date, nullable=True)
    forma_pagamento = Column(String(30), nullable=True)
    observacao      = Column(Text, nullable=True)
    criado_em       = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    proposta = relationship("Proposta", back_populates="pagamentos")


class PropostaHonorarioExito(Base):
    __tablename__ = "proposta_honorario_exito"

    id                      = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id             = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), unique=True, nullable=False)
    tem_exito               = Column(Boolean, default=True)
    percentual              = Column(Numeric(5, 2), default=30)
    base_calculo            = Column(String(50),  default=BaseCalculoExito.proveito_economico)
    base_calculo_descricao  = Column(Text, nullable=True)
    justificativa_interna   = Column(Text, nullable=True)   # obrigatória quando % ≠ 30
    texto_personalizado     = Column(Text, nullable=True)   # redação do PDF
    criado_em               = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    atualizado_em           = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    proposta = relationship("Proposta", back_populates="honorario_exito")


class PropostaHonorarioRecorrente(Base):
    """Honorários mensais recorrentes (assessoria contínua)."""
    __tablename__ = "proposta_honorario_recorrente"

    id               = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id      = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), unique=True, nullable=False)
    tem_recorrente   = Column(Boolean, default=False)
    valor_mensal     = Column(Numeric(12, 2), nullable=True)
    dia_vencimento   = Column(Integer, nullable=True)  # dia do mês: 1-31
    forma_pagamento  = Column(String(30), nullable=True)
    observacao       = Column(Text, nullable=True)
    criado_em        = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    proposta = relationship("Proposta", back_populates="honorario_recorrente")


class PropostaLog(Base):
    __tablename__ = "proposta_logs"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id     = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), nullable=False)
    usuario_id      = Column(UUID(as_uuid=True), ForeignKey("usuarios.id"), nullable=True)
    acao            = Column(String(100), nullable=False)
    status_anterior = Column(String(30),  nullable=True)
    status_novo     = Column(String(30),  nullable=True)
    observacao      = Column(Text, nullable=True)
    dados_extras    = Column(JSONB, nullable=True)
    criado_em       = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    proposta = relationship("Proposta", back_populates="logs")
    usuario  = relationship("Usuario",  foreign_keys=[usuario_id])


class PropostaVersao(Base):
    __tablename__ = "proposta_versoes"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), nullable=False)
    versao      = Column(Integer, nullable=False)
    snapshot    = Column(JSONB, nullable=False)  # cópia completa do estado
    motivo      = Column(Text, nullable=True)
    criado_por  = Column(UUID(as_uuid=True), ForeignKey("usuarios.id"), nullable=True)
    criado_em   = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    proposta = relationship("Proposta", back_populates="versoes")


class PropostaAceite(Base):
    __tablename__ = "proposta_aceites"

    id                = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    proposta_id       = Column(UUID(as_uuid=True), ForeignKey("propostas.id"), unique=True, nullable=False)
    token             = Column(UUID(as_uuid=True), unique=True, default=uuid.uuid4)
    token_expira_em   = Column(DateTime(timezone=True), nullable=False)
    status            = Column(String(20), default="pendente")  # pendente | aceito | expirado
    ip                = Column(String(50),  nullable=True)
    user_agent        = Column(String(500), nullable=True)
    nome_aceitante    = Column(String(300), nullable=True)
    cpf_cnpj_aceitante = Column(String(20), nullable=True)
    aceito_em         = Column(DateTime(timezone=True), nullable=True)
    criado_em         = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    proposta = relationship("Proposta", back_populates="aceite")


class ContadorProposta(Base):
    """Contador sequencial por ano para numeração de propostas."""
    __tablename__ = "contadores_proposta"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ano            = Column(Integer, unique=True, nullable=False)
    ultimo_numero  = Column(Integer, default=0)
