import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Boolean
from sqlalchemy.dialects.postgresql import UUID
from src.core.database import Base

class FileMetadata(Base):
    __tablename__ = "files"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id = Column(UUID(as_uuid=True), index=True, nullable=False)
    original_name = Column(String(255), nullable=False)
    storage_path = Column(String(512), unique=True, nullable=False)
    content_type = Column(String(100))
    file_size = Column(Integer) # in bytes
    category = Column(String(20), nullable=False, default="files", index=True)
    file_extension = Column(String(20), nullable=True, index=True)
    is_view_once = Column(Boolean, nullable=False, default=False)
    deleted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<File {self.original_name} ({self.file_size} bytes)>"
