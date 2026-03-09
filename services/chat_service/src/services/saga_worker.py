import json
import uuid
import aio_pika
from src.core.config import settings
from src.core.database import async_session

async def chat_cleanup_worker():
    """
    SAGA STEP 3: CHAT SERVICE (Choreography)
    - Delete all messages sent by this user.
    - Delete messages received by this user (if privacy requirement).
    """
    connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
    async with connection:
        channel = await connection.channel()
        exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
        queue = await channel.declare_queue("chat_service_saga_cleanup", durable=True)
        await queue.bind(exchange, routing_key="saga.account.deletion.started")

        print("👂 Chat Service Saga Worker: Ready for cleanup...")
        async with queue.iterator() as queue_iter:
            async for message in queue_iter:
                async with message.process():
                    payload = json.loads(message.body)
                    user_id = payload.get("user_id")
                    
                    async with async_session() as session:
                        print(f"🧹 Scrubbing Chat History for user {user_id}...")
                        # Delete all messages from/to this user
                        await session.execute(f"DELETE FROM messages WHERE sender_id = '{user_id}' OR receiver_id = '{user_id}'")
                        await session.commit()
                        
                    print(f"✅ Chat Service Saga: Messaging scrubbed for {user_id}")
