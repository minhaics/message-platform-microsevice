import json
import asyncio
import aio_pika
from src.core.config import settings
from src.api.notification import manager

async def rabbit_consumer():
    while True:
        try:
            connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            async with connection:
                channel = await connection.channel()
                await channel.set_qos(prefetch_count=50)
                exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)

                queue = await channel.declare_queue("notification_service_events", durable=True)
                await queue.bind(exchange, routing_key="notify.#")

                async with queue.iterator() as queue_iter:
                    async for message in queue_iter:
                        async with message.process():
                            data = json.loads(message.body)
                            receiver_id = data.get("receiver_id")
                            if receiver_id:
                                await manager.notify_user(str(receiver_id), data)
        except Exception as exc:
            print(f"❌ Notification Worker Error: {exc}")
            await asyncio.sleep(3)
