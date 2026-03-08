import os
import redis
import json
import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Dict
import uuid

from database import engine, Base, get_db
import models

app = FastAPI(title="Messenger Chat Service", version="1.0.0")

# 🧠 Redis for Real-time Pub/Sub (Cross-node communication)
redis_client = redis.Redis(
    host=os.getenv("REDIS_HOST", "localhost"),
    port=int(os.getenv("REDIS_PORT", 6379)),
    db=0,
    decode_responses=True
)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

# 🌐 Connection Manager
class ConnectionManager:
    def __init__(self):
        # Local connections on THIS instance
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        # Mark as online in Redis
        redis_client.set(f"presence:{user_id}", "online", ex=60)

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        redis_client.delete(f"presence:{user_id}")

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            await self.active_connections[user_id].send_json(message)

manager = ConnectionManager()

# 📡 Redis Pub/Sub Listener
async def redis_listener():
    pubsub = redis_client.pubsub()
    pubsub.subscribe("chat_messages")
    
    while True:
        try:
            message = pubsub.get_message(ignore_subscribe_messages=True)
            if message:
                data = json.loads(message['data'])
                receiver_id = data.get("receiver_id")
                # If receiver is on THIS node, deliver it
                await manager.send_personal_message(data, receiver_id)
            await asyncio.sleep(0.01)
        except Exception as e:
            print(f"Redis Listener Error: {e}")
            await asyncio.sleep(1)

@app.on_event("startup")
async def start_listener():
    asyncio.create_task(redis_listener())

# 🔌 WebSocket Endpoint
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(user_id, websocket)
    try:
        while True:
            # Receive message from client
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            # 💾 Save to DB (Simplified for now)
            # receiver_id = message_data.get("receiver_id")
            # content = message_data.get("content")
            
            # 📢 Broadcast via Redis (So all nodes see it)
            redis_client.publish("chat_messages", json.dumps({
                "sender_id": user_id,
                "receiver_id": message_data.get("receiver_id"),
                "content": message_data.get("content"),
                "timestamp": str(uuid.uuid4()) # Fake timestamp for now
            }))
            
    except WebSocketDisconnect:
        manager.disconnect(user_id)
@app.get("/chat/health")
async def health():
    return {"status": "Chat Service is alive"}
