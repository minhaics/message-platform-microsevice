import json
import uuid

import aio_pika
import redis
from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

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


def _validate_user(user_id: str | None) -> str:
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing user identity.")
    try:
        uuid.UUID(user_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid user id format.") from exc
    return user_id


async def emit_view_once_event(payload: dict) -> None:
    connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
    async with connection:
        channel = await connection.channel()
        exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
        await exchange.publish(
            aio_pika.Message(
                body=json.dumps(payload).encode(),
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
            ),
            routing_key="saga.media.view_once.opened",
        )


@router.get("/history/{user_id}/{target_id}")
async def get_history(
    user_id: str,
    target_id: str,
    limit: int = Query(50),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db)
):
    _validate_user(user_id)
    service = MessagingService(db, redis_client)
    history = await service.get_history(user_id, target_id, limit, offset)
    return history


@router.post("/view-once/{message_id}/open")
async def open_view_once_media(
    message_id: str,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    viewer_id = _validate_user(user_id)
    service = MessagingService(db, redis_client)
    try:
        opened = await service.open_view_once_message(message_id, viewer_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    await emit_view_once_event(
        {
            "message_id": opened["message_id"],
            "storage_path": opened["storage_path"],
            "owner_id": opened["sender_id"],
            "opened_by": viewer_id,
            "delete_in_seconds": 10,
        }
    )
    return {
        "status": "opened",
        "message_id": opened["message_id"],
        "storage_path": opened["storage_path"],
        "viewed_at": opened["viewed_at"],
        "delete_in_seconds": 10,
    }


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
