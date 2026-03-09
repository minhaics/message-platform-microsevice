from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
import redis
from src.core.database import get_db
from src.core.config import settings
from src.services.messaging import MessagingService

router = APIRouter(prefix="/chat", tags=["History"])

redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=0,
    decode_responses=True
)

@router.get("/history/{user_id}/{target_id}")
async def get_history(
    user_id: str, 
    target_id: str, 
    limit: int = Query(50), 
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db)
):
    service = MessagingService(db, redis_client)
    history = await service.get_history(user_id, target_id, limit, offset)
    
    # Format output (handle UUIDs and objects)
    return history


@router.get("/presence/{user_id}")
async def get_presence(user_id: str):
    is_online = redis_client.get(f"presence:{user_id}") == "online"
    return {
        "user_id": user_id,
        "is_online": is_online,
        "last_seen": None if is_online else redis_client.get(f"presence:last_seen:{user_id}"),
    }


@router.get("/health")
async def health():
    return {"status": "Chat Service is alive"}
