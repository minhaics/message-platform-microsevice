import json
import uuid
import aio_pika
from sqlalchemy import text
from src.core.config import settings
from src.core.database import async_session

async def social_cleanup_worker():
    """
    SAGA STEP 2: USER SERVICE (Choreography)
    - Delete Profile.
    - Delete all Friendships.
    """
    connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
    async with connection:
        channel = await connection.channel()
        exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
        queue = await channel.declare_queue("user_service_saga_cleanup", durable=True)
        await queue.bind(exchange, routing_key="saga.account.deletion.started")

        print("👂 User Service Saga Worker: Ready for cleanup...")
        async with queue.iterator() as queue_iter:
            async for message in queue_iter:
                async with message.process():
                    payload = json.loads(message.body)
                    user_id = payload.get("user_id")
                    uuid.UUID(user_id)
                    
                    async with async_session() as session:
                        print(f"🧹 Cleaning up Social Data for user {user_id}...")
                        
                        # Delete Profile
                        await session.execute(
                            text("DELETE FROM profiles WHERE id = :user_id"),
                            {"user_id": user_id},
                        )
                        
                        # Delete Friendships (bidirectional)
                        await session.execute(
                            text("DELETE FROM friendships WHERE requestor_id = :user_id OR receiver_id = :user_id"),
                            {"user_id": user_id},
                        )
                        await session.execute(
                            text("DELETE FROM blocked_users WHERE user_id = :user_id OR blocked_id = :user_id"),
                            {"user_id": user_id},
                        )
                        
                        await session.commit()
                        
                    print(f"✅ User Service Saga: Cleanup done for {user_id}")
