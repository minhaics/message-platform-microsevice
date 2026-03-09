import asyncio
import json
import uuid

import aio_pika
from sqlalchemy import text

from src.core.config import settings
from src.core.database import async_session


async def _cleanup_social_data(user_id: str) -> None:
    try:
        parsed_user = str(uuid.UUID(user_id))
    except ValueError:
        return

    async with async_session() as session:
        await session.execute(
            text("DELETE FROM profiles WHERE id = :user_id"),
            {"user_id": parsed_user},
        )
        await session.execute(
            text("DELETE FROM friendships WHERE requestor_id = :user_id OR receiver_id = :user_id"),
            {"user_id": parsed_user},
        )
        await session.execute(
            text("DELETE FROM blocked_users WHERE user_id = :user_id OR blocked_id = :user_id"),
            {"user_id": parsed_user},
        )
        await session.commit()

    print(f"✅ User Service Saga: cleanup done for {parsed_user}")


async def social_cleanup_worker() -> None:
    while True:
        try:
            connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            async with connection:
                channel = await connection.channel()
                exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
                queue = await channel.declare_queue("user_service_saga_cleanup", durable=True)
                await queue.bind(exchange, routing_key="saga.account.deletion.started")

                print("👂 User Service Saga Worker: listening for account cleanup...")
                async with queue.iterator() as queue_iter:
                    async for message in queue_iter:
                        async with message.process():
                            payload = json.loads(message.body)
                            await _cleanup_social_data(payload.get("user_id", ""))
        except Exception as exc:
            print(f"❌ User Saga Worker Error: {exc}")
            await asyncio.sleep(5)
