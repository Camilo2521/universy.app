import uuid
from sqlalchemy import Column, Text, Integer, Float, Boolean, ForeignKey
from sqlalchemy import TIMESTAMP
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.database import Base


class RepSession(Base):
    __tablename__ = "rep_sessions"

    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    external_id         = Column(Text, nullable=False, index=True)
    exercise_type       = Column(Text, nullable=False)
    mode                = Column(Text, nullable=False, default="mediapipe")
    started_at          = Column(TIMESTAMP(timezone=True), nullable=False)
    ended_at            = Column(TIMESTAMP(timezone=True), nullable=True)
    total_reps          = Column(Integer, nullable=False, default=0)
    total_sets          = Column(Integer, nullable=False, default=0)
    calories_burned     = Column(Float, nullable=True)
    avg_form_score      = Column(Float, nullable=True)
    notes               = Column(Text, nullable=True)
    synced_from_offline = Column(Boolean, default=False)
    created_at          = Column(TIMESTAMP(timezone=True), nullable=False)

    sets = relationship("RepSet", back_populates="session", cascade="all, delete-orphan")


class RepSet(Base):
    __tablename__ = "rep_sets"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id     = Column(UUID(as_uuid=True), ForeignKey("rep_sessions.id", ondelete="CASCADE"), nullable=False)
    set_number     = Column(Integer, nullable=False)
    reps           = Column(Integer, nullable=False)
    duration_sec   = Column(Float, nullable=True)
    form_score     = Column(Float, nullable=True)
    keypoints_json = Column(JSONB, nullable=True)
    created_at     = Column(TIMESTAMP(timezone=True), nullable=False)

    session = relationship("RepSession", back_populates="sets")
