import asyncio
import json
import uuid
from datetime import datetime

import aio_pika
from sqlalchemy import text

from src.core.config import settings
from src.core.database import async_session
from src.services.minio_client import remove_object_if_exists


async def _handle_account_cleanup(user_id: str) -> None:
    try:
        user_uuid = str(uuid.UUID(user_id))
    except ValueError:
        return

    async with async_session() as session:
        res = await session.execute(
            text(
                "SELECT storage_path FROM files "
                "WHERE owner_id = :user_id AND deleted_at IS NULL"
            ),
            {"user_id": user_uuid},
        )
        paths = res.scalars().all()

        for path in paths:
            remove_object_if_exists(path)

        await session.execute(
            text("DELETE FROM files WHERE owner_id = :user_id"),
            {"user_id": user_uuid},
        )
        await session.commit()

    print(f"✅ Storage Service Saga: account cleanup completed for {user_uuid}")


async def _handle_view_once_cleanup(payload: dict) -> None:
    storage_path = payload.get("storage_path")
    if not storage_path:
        return

    delay_seconds = int(payload.get("delete_in_seconds", 10))
    if delay_seconds < 0:
        delay_seconds = 0
    await asyncio.sleep(delay_seconds)

    async with async_session() as session:
        remove_object_if_exists(storage_path)
        await session.execute(
            text(
                "UPDATE files "
                "SET deleted_at = :deleted_at "
                "WHERE storage_path = :storage_path"
            ),
            {"deleted_at": datetime.utcnow(), "storage_path": storage_path},
        )
        await session.commit()

    print(f"🗑️ Storage Service Saga: view-once cleanup completed for {storage_path}")


async def storage_cleanup_worker() -> None:
    while True:
        try:
            connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            async with connection:
                channel = await connection.channel()
                exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
                queue = await channel.declare_queue("storage_service_saga_cleanup", durable=True)
                await queue.bind(exchange, routing_key="saga.account.deletion.started")
                await queue.bind(exchange, routing_key="saga.media.view_once.opened")

                print("👂 Storage Service Saga Worker: listening for cleanup events...")
                async with queue.iterator() as queue_iter:
                    async for message in queue_iter:
                        async with message.process():
                            payload = json.loads(message.body)
                            routing_key = message.routing_key
                            if routing_key == "saga.account.deletion.started":
                                await _handle_account_cleanup(payload.get("user_id", ""))
                            elif routing_key == "saga.media.view_once.opened":
                                await _handle_view_once_cleanup(payload)
        except Exception as exc:
            print(f"❌ Storage Saga Worker Error: {exc}")
            await asyncio.sleep(5)
