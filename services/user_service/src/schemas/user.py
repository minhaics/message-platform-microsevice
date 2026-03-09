from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ProfileOut(BaseModel):
    id: UUID
    username: str
    display_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    is_public: bool

    class Config:
        from_attributes = True


class FriendshipRequestQuery(BaseModel):
    friend_id: UUID


class FriendshipAcceptQuery(BaseModel):
    requestor_id: UUID


class SyncProfileRequest(BaseModel):
    id: Optional[UUID] = None
    username: str
    display_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    is_public: bool = True


class MessageResponse(BaseModel):
    message: str
    created_at: Optional[datetime] = None


class FriendRequestOut(BaseModel):
    requestor_id: UUID
    receiver_id: UUID
    status: str
    username: Optional[str] = None
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
