import uuid
import json
import redis
import aio_pika
from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_

from src.core.config import settings
from src.core.database import get_db
from src.core import security
from src.models.user import User
from src.schemas import user as schemas

router = APIRouter(prefix="/auth", tags=["Authentication"])

# 🧠 Redis Sync Connection
redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=0,
    decode_responses=True
)

def sync_token_version_to_redis(user_id: str, version: int):
    try:
        redis_client.set(f"token_ver:{user_id}", version)
    except redis.RedisError:
        # Do not block auth flow if cache is temporarily unavailable.
        pass


async def emit_profile_sync_event(user: User) -> None:
    try:
        connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
        async with connection:
            channel = await connection.channel()
            exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
            payload = {
                "id": str(user.id),
                "username": user.username,
                "phone_number": user.phone_number,
                "display_name": user.username,
                "is_public": True,
            }
            await exchange.publish(
                aio_pika.Message(
                    body=json.dumps(payload).encode(),
                    delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                ),
                routing_key="user.profile.sync",
            )
    except Exception:
        # Do not fail auth flow if event bus is temporarily unavailable.
        pass

@router.post("/register", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
async def register(user_in: schemas.UserCreate, db: AsyncSession = Depends(get_db)):
    normalized_phone = user_in.phone_number.strip()
    res = await db.execute(
        select(User).filter(
            (User.username == user_in.username) | (User.phone_number == normalized_phone)
        )
    )
    if res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Username or phone number already registered.")
    
    new_user = User(
        username=user_in.username,
        email=f"{normalized_phone}@phone.local",
        phone_number=normalized_phone,
        password_hash=security.hash_password(user_in.password),
        token_version=1
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    sync_token_version_to_redis(str(new_user.id), new_user.token_version)
    await emit_profile_sync_event(new_user)
    return new_user

@router.post("/login", response_model=schemas.Token)
async def login(user_in: schemas.UserLogin, db: AsyncSession = Depends(get_db)):
    identifier = user_in.identifier.strip()
    res = await db.execute(
        select(User).filter(or_(User.username == identifier, User.phone_number == identifier))
    )
    user = res.scalar_one_or_none()
    
    if not user or not security.verify_password(user.password_hash, user_in.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")
    
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled.")

    access_token = security.create_access_token(str(user.id), user.username, user.token_version)
    refresh_token = security.create_refresh_token(str(user.id), user.token_version)
    
    sync_token_version_to_redis(str(user.id), user.token_version)
    await emit_profile_sync_event(user)

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }

@router.post("/refresh", response_model=schemas.Token)
async def refresh(refresh_in: schemas.RefreshRequest, db: AsyncSession = Depends(get_db)):
    payload = security.decode_token(refresh_in.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token.")

    user_id = payload.get("sub")
    token_ver = payload.get("token_ver")

    res = await db.execute(select(User).filter(User.id == uuid.UUID(user_id)))
    user = res.scalar_one_or_none()

    if not user or user.token_version != token_ver:
        raise HTTPException(status_code=401, detail="Session expired or revoked.")

    access_token = security.create_access_token(str(user.id), user.username, user.token_version)
    new_refresh_token = security.create_refresh_token(str(user.id), user.token_version)
    
    sync_token_version_to_redis(str(user.id), user.token_version)
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    }

@router.post("/logout")
async def logout(
    logout_in: schemas.LogoutRequest, 
    user_id: str = Header(None, alias="X-User-ID"), 
    db: AsyncSession = Depends(get_db)
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing authenticated user id.")

    if logout_in.all_devices:
        try:
            uid = uuid.UUID(user_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid user id format.")

        res = await db.execute(select(User).filter(User.id == uid))
        user = res.scalar_one_or_none()
        if user:
            user.token_version += 1
            await db.commit()
            sync_token_version_to_redis(str(user.id), user.token_version)
            return {"message": "Logged out of all devices."}
        raise HTTPException(status_code=404, detail="User not found.")
    
    return {"message": "Logged out successfully."}
