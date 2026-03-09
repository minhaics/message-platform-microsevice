import uuid
from sqlalchemy import Column, String, Boolean, Enum, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from src.core.database import Base
import enum

class FriendshipStatus(enum.Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    BLOCKED = "blocked"

class Profile(Base):
    __tablename__ = "profiles"

    # User ID matches the ID from Auth Service (Cross-service reference)
    id = Column(UUID(as_uuid=True), primary_key=True)
    username = Column(String, index=True, nullable=False)
    phone_number = Column(String(20), unique=True, index=True, nullable=True)
    display_name = Column(String(100))
    bio = Column(String(255))
    avatar_url = Column(String, default="https://ui-avatars.com/api/?name=User")
    
    is_public = Column(Boolean, default=True)

class Friendship(Base):
    __tablename__ = "friendships"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    requestor_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    receiver_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    status = Column(Enum(FriendshipStatus), default=FriendshipStatus.PENDING)

    # Ensure no duplicate friend requests
    __table_args__ = (UniqueConstraint('requestor_id', 'receiver_id', name='_friend_request_uc'),)

class BlockedUser(Base):
    __tablename__ = "blocked_users"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    blocked_id = Column(UUID(as_uuid=True), nullable=False, index=True)
