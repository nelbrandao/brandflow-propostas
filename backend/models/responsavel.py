from sqlalchemy import Column, String, Boolean, DateTime
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime, timezone
import uuid
from database.connection import Base


class Responsavel(Base):
    __tablename__ = "responsaveis"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome       = Column(String(300), nullable=False)   # nome completo com Dr./Dra.
    nome_curto = Column(String(100), nullable=True)    # ex: "Dr. Nelson"
    oab        = Column(String(50),  nullable=False)   # ex: "OAB/PR 93.834"
    email      = Column(String(200), nullable=True)
    ativo      = Column(Boolean, default=True)
    criado_em  = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
