import os
import uuid
import redis
import json
from datetime import datetime
from fastapi import FastAPI, Depends, HTTPException, status, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from database import engine, Base, get_db
import models
import schemas
import security

# 🧠 Redis Sync Connection
redis_client = redis.Redis(
    host=os.getenv("REDIS_HOST", "localhost"),
    port=int(os.getenv("REDIS_PORT", 6379)),
    db=0,
    decode_responses=True
)

def sync_token_version_to_redis(user_id: str, version: int):
    """Update global state for instant session revocation."""
    redis_client.set(f"token_ver:{user_id}", version)

# 🚀 Init Auth Service (FastAPI)
app = FastAPI(title="Messenger Auth Service", version="1.0.0")

# 🌐 CORS Configuration (Internal Gateway Access)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to Gateway
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 🛠️ Startup: Auto-migrate Database
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        # Create tables automatically for easier developer onboarding
        await conn.run_sync(Base.metadata.create_all)

# 🆕 Registration Endpoint
@app.post("/auth/register", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
async def register(user_in: schemas.UserCreate, db: AsyncSession = Depends(get_db)):
    # Check if username exists
    existing_user = await db.execute(select(models.User).filter(
        (models.User.username == user_in.username) | (models.User.email == user_in.email)
    ))
    if existing_user.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Username or Email already registered.")
    
    # Store with secure hash
    new_user = models.User(
        username=user_in.username,
        email=user_in.email,
        password_hash=security.hash_password(user_in.password),
        token_version=1
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    # Sync to Redis for instant verification
    sync_token_version_to_redis(str(new_user.id), new_user.token_version)
    
    return new_user

# 🔑 Login Endpoint (Identity Issuance)
@app.post("/auth/login", response_model=schemas.Token)
async def login(user_in: schemas.UserLogin, db: AsyncSession = Depends(get_db)):
    # Find user
    res = await db.execute(select(models.User).filter(models.User.username == user_in.username))
    user = res.scalar_one_or_none()
    
    if not user or not security.verify_password(user.password_hash, user_in.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")
    
    # Health check: Account must be active
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled.")

    # Issue Tokens (Access + Refresh)
    access_token = security.create_access_token(str(user.id), user.username, user.token_version)
    refresh_token = security.create_refresh_token(str(user.id), user.token_version)
    
    # Ensure Redis has the latest version (Self-healing in case of DB sync issues)
    sync_token_version_to_redis(str(user.id), user.token_version)

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": 1800 # 30 mins
    }

# 🔄 Token Refresh (Silent Session Renewal)
@app.post("/auth/refresh", response_model=schemas.Token)
async def refresh(refresh_in: schemas.RefreshRequest, db: AsyncSession = Depends(get_db)):
    payload = security.decode_token(refresh_in.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token.")

    user_id = payload.get("sub")
    token_ver = payload.get("token_ver")

    # Fetch user from DB to check version
    res = await db.execute(select(models.User).filter(models.User.id == uuid.UUID(user_id)))
    user = res.scalar_one_or_none()

    if not user or user.token_version != token_ver:
        # Security Breach: Token version mismatch (Revoked)
        raise HTTPException(status_code=401, detail="Session expired or revoked.")

    # Re-issue new tokens with latest data
    access_token = security.create_access_token(str(user.id), user.username, user.token_version)
    new_refresh_token = security.create_refresh_token(str(user.id), user.token_version)
    
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer"
    }

# 🚪 Logout Everywhere (Security Mechanism)
@app.post("/auth/logout")
async def logout(
    logout_in: schemas.LogoutRequest, 
    user_id: str = Header(None, alias="X-User-ID"), 
    db: AsyncSession = Depends(get_db)
):
    """
    If 'all_devices' is True, we increment 'token_version'.
    Instantly invalidates all existing JWTs.
    """
    if logout_in.all_devices:
        # Fetch and Bump version
        res = await db.execute(select(models.User).filter(models.User.id == uuid.UUID(user_id)))
        user = res.scalar_one_or_none()
        if user:
            user.token_version += 1
            await db.commit()
            
            # Sync new version to Redis to kill all existing JWTs immediately
            sync_token_version_to_redis(str(user.id), user.token_version)
            
            return {"message": f"Logged out of all devices. New version: {user.token_version}"}
    
    return {"message": "Logged out successfully (Session version preserved)."}

# 🏥 Health Check API
@app.get("/auth/health")
async def health():
    return {"status": "Auth Service is alive", "timestamp": datetime.now()}
