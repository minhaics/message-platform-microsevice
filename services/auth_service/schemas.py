from pydantic import BaseModel, EmailStr, Field
from uuid import UUID
from datetime import datetime
from typing import Optional

# 🆕 Registration Input (Strict Validation)
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)

# 🔑 Login Input
class UserLogin(BaseModel):
    username: str
    password: str

# 🎫 Token Output (Envelope for Next.js)
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int = 1800 # 30 mins

# 👤 Public User Profile (Filtered info)
class UserOut(BaseModel):
    id: UUID
    username: str
    email: EmailStr
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# 🔄 Refresh Request
class RefreshRequest(BaseModel):
    refresh_token: str

# 🛑 Logout Request
class LogoutRequest(BaseModel):
    all_devices: bool = False
