import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, Boolean
from sqlalchemy.dialects.postgresql import UUID
from src.core.database import Base

class MessageIndex(Base):
    __tablename__ = "message_index"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    original_id = Column(UUID(as_uuid=True), index=True)
    sender_id = Column(UUID(as_uuid=True), index=True)
    receiver_id = Column(UUID(as_uuid=True), index=True)
    content = Column(Text, index=True)
    message_type = Column(String(50), default="text", index=True)
    has_media = Column(Boolean, default=False)
    has_link = Column(Boolean, default=False)
    is_view_once = Column(Boolean, default=False)
    file_extension = Column(String(20), nullable=True, index=True)
    storage_path = Column(String(512), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
