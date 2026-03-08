import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, Integer, DateTime
from sqlalchemy.dialects.postgresql import UUID
from database import Base

# 👤 Auth User Model (Security Layer)
class User(Base):
    __tablename__ = "users"

    # 🆔 Primary Key (UUID for better security across microservices)
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # 🔑 Credentials (Unique indices for performance)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    
    # 🛡️ Token Versioning (Mechanism for "Logout Everywhere")
    # Each time a user logs out of all devices, we bump this number.
    token_version = Column(Integer, default=1, nullable=False)

    # 🚦 Account Status
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<User {self.username} (v:{self.token_version})>"
