import os
import asyncio
import json
import aio_pika
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Header
from typing import Dict

app = FastAPI(title="Messenger Notification Service", version="1.0.0")

# 📡 Connection HUB for Notifications
class NotificationManager:
    def __init__(self):
        self.active_sockets: Dict[str, WebSocket] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_sockets[user_id] = websocket

    def disconnect(self, user_id: str):
        if user_id in self.active_sockets:
            del self.active_sockets[user_id]

    async def notify_user(self, user_id: str, payload: dict):
        if user_id in self.active_sockets:
            await self.active_sockets[user_id].send_json(payload)

manager = NotificationManager()

# 🐇 RabbitMQ Settings
RABBITMQ_URL = os.getenv("RABBITMQ_URL", "amqp://guest:guest@localhost:5672/")

# 🎧 Event Consumer: Listen for "system_events"
async def rabbit_consumer():
    connection = await aio_pika.connect_robust(RABBITMQ_URL)
    async with connection:
        channel = await connection.channel()
        # Declare exchange for all notifications
        exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
        
        # Unique queue for THIS notification instance
        queue = await channel.declare_queue(exclusive=True)
        await queue.bind(exchange, routing_key="notify.#")

        async with queue.iterator() as queue_iter:
            async for message in queue_iter:
                async with message.process():
                    data = json.loads(message.body)
                    receiver_id = data.get("receiver_id")
                    if receiver_id:
                        # 🚀 Push to User through WebSocket
                        await manager.notify_user(receiver_id, data)

@app.on_event("startup")
async def start_rabbit():
    asyncio.create_task(rabbit_consumer())

# 🔌 WebSocket Endpoint for Notifications
@app.websocket("/ws/notifications/{user_id}")
async def notification_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(user_id, websocket)
    try:
        while True:
            # Just keep connection alive, client usually doesn't send here
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(user_id)

@app.get("/notification/health")
async def health():
    return {"status": "Notification Service is active"}
