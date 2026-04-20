import uuid
from sqlalchemy import Column, Text, Integer
from sqlalchemy import TIMESTAMP
from sqlalchemy.dialects.postgresql import UUID, JSONB
from pgvector.sqlalchemy import Vector
from app.database import Base


class Document(Base):
    __tablename__ = "documents"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source      = Column(Text, nullable=False)
    title       = Column(Text, nullable=False)
    chunk_index = Column(Integer, nullable=False, default=0)
    content     = Column(Text, nullable=False)
    embedding   = Column(Vector(384), nullable=True)   # all-MiniLM-L6-v2 → 384 dims
    token_count = Column(Integer, nullable=True)
    ingested_at = Column(TIMESTAMP(timezone=True), nullable=False)


class RagQuery(Base):
    __tablename__ = "rag_queries"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    external_id = Column(Text, nullable=False)
    query_type  = Column(Text, nullable=False)
    prompt      = Column(Text, nullable=False)
    response    = Column(Text, nullable=False)
    sources_used= Column(JSONB, nullable=True)
    tokens_in   = Column(Integer, nullable=True)
    tokens_out  = Column(Integer, nullable=True)
    latency_ms  = Column(Integer, nullable=True)
    created_at  = Column(TIMESTAMP(timezone=True), nullable=False)
