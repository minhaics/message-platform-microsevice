import json
import asyncio
from datetime import datetime, timezone
from typing import Dict, Set
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.ext.asyncio import AsyncSession
import aio_pika

from src.core.config import settings
from src.core.database import get_db, engine
from src.services.grpc_client import user_client
from src.services.messaging import MessagingService

# 🧠 Redis Client for Presence and PubSub
import redis
redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=0,
    decode_responses=True
)

router = APIRouter(tags=["Chat"])


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _presence_key(user_id: str) -> str:
    return f"presence:{user_id}"


def _last_seen_key(user_id: str) -> str:
    return f"presence:last_seen:{user_id}"


async def emit_notification_event(payload: dict) -> None:
    try:
        connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
        async with connection:
            channel = await connection.channel()
            exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
            await exchange.publish(
                aio_pika.Message(
                    body=json.dumps(payload).encode(),
                    delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                ),
                routing_key="notify.new_message",
            )
    except Exception as exc:
        print(f"Notification publish error: {exc}")


async def emit_search_index_event(payload: dict) -> None:
    try:
        connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
        async with connection:
            channel = await connection.channel()
            exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
            await exchange.publish(
                aio_pika.Message(
                    body=json.dumps(payload).encode(),
                    delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                ),
                routing_key="search.index.message",
            )
    except Exception as exc:
        print(f"Search index publish error: {exc}")


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.presence_watchers: Dict[str, Set[str]] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        redis_client.set(_presence_key(user_id), "online", ex=settings.PRESENCE_TTL_SECONDS)
        redis_client.set(_last_seen_key(user_id), _utc_now_iso())

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        redis_client.delete(_presence_key(user_id))
        redis_client.set(_last_seen_key(user_id), _utc_now_iso())
        self.remove_watcher(user_id)

    def watch_presence(self, watcher_id: str, target_id: str):
        watchers = self.presence_watchers.setdefault(target_id, set())
        watchers.add(watcher_id)

    def remove_watcher(self, watcher_id: str):
        for watchers in self.presence_watchers.values():
            watchers.discard(watcher_id)

    async def broadcast_presence(self, target_id: str, is_online: bool, last_seen: str | None):
        watchers = self.presence_watchers.get(target_id, set())
        payload = {
            "type": "PRESENCE",
            "user_id": target_id,
            "is_online": is_online,
            "last_seen": last_seen,
        }
        for watcher_id in list(watchers):
            await self.send_personal_message(payload, watcher_id)

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_json(message)
            except Exception:
                self.disconnect(user_id)

manager = ConnectionManager()

async def redis_listener():
    pubsub = redis_client.pubsub()
    pubsub.subscribe("chat_events")
    while True:
        try:
            message = pubsub.get_message(ignore_subscribe_messages=True)
            if message:
                data = json.loads(message['data'])
                receiver_id = data.get("receiver_id")
                if receiver_id:
                    await manager.send_personal_message(data, receiver_id)
            await asyncio.sleep(0.01)
        except Exception as e:
            print(f"Redis Listener Error: {e}")
            await asyncio.sleep(1)

@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(user_id, websocket)
    await manager.broadcast_presence(user_id, is_online=True, last_seen=None)
    
    # Init Messaging Service with temporary session
    async with AsyncSession(engine) as session:
        messaging_service = MessagingService(session, redis_client)
        
        try:
            while True:
                raw_data = await websocket.receive_text()
                data = json.loads(raw_data)
                redis_client.set(_presence_key(user_id), "online", ex=settings.PRESENCE_TTL_SECONDS)
                
                action = data.get("action", "send_message")
                
                if action == "send_message":
                    receiver_id = data.get("receiver_id")
                    content = data.get("content")
                    reply_to_id = data.get("reply_to_id")
                    msg_type = data.get("type", "text")
                    view_once = bool(data.get("view_once", False))

                    # Backward-compatible cloud normalization:
                    # old clients may send receiver_id == current user for self-chat.
                    if receiver_id == user_id:
                        receiver_id = "my-cloud"

                    # 🛡️ gRPC Security Check
                    if receiver_id != "my-cloud":
                        is_authorized = await user_client.can_message(user_id, receiver_id)
                        if not is_authorized:
                            await websocket.send_json({"error": "SECURITY_BLOCK", "message": "Bạn chỉ có thể nhắn tin cho bạn bè."})
                            continue

                    # 💾 Save to DB
                    msg = await messaging_service.save_message(
                        user_id,
                        receiver_id,
                        content,
                        msg_type,
                        reply_to_id,
                        view_once=view_once,
                    )
                    
                    # 📢 Broadcast via Redis
                    event_payload = {
                        "type": "NEW_MESSAGE",
                        "id": str(msg.id),
                        "sender_id": user_id,
                        "receiver_id": receiver_id,
                        "content": content,
                        "msg_type": msg_type,
                        "reply_to_id": reply_to_id,
                        "is_view_once": view_once,
                        "timestamp": str(msg.created_at)
                    }
                    redis_client.publish("chat_events", json.dumps(event_payload))

                    await emit_search_index_event(
                        {
                            "id": str(msg.id),
                            "sender_id": user_id,
                            "receiver_id": str(msg.receiver_id),
                            "content": content,
                            "message_type": msg_type,
                            "is_view_once": view_once,
                            "created_at": _utc_now_iso(),
                        }
                    )

                    is_receiver_online = redis_client.get(_presence_key(receiver_id)) == "online"
                    if not is_receiver_online and receiver_id != "my-cloud":
                        await emit_notification_event(
                            {
                                "type": "NEW_MESSAGE",
                                "receiver_id": receiver_id,
                                "sender_id": user_id,
                                "message": f"Bạn có tin nhắn mới từ {user_id}",
                                "created_at": _utc_now_iso(),
                            }
                        )

                elif action == "reaction":
                    message_id = data.get("message_id")
                    emoji = data.get("emoji")
                    await messaging_service.add_reaction(message_id, user_id, emoji)
                    
                    redis_client.publish("chat_events", json.dumps({
                        "type": "REACTION",
                        "message_id": message_id,
                        "user_id": user_id,
                        "emoji": emoji,
                        "receiver_id": data.get("receiver_id") # To notify the other person
                    }))

                elif action == "recall":
                    message_id = data.get("message_id")
                    if await messaging_service.recall_message(message_id, user_id):
                        redis_client.publish("chat_events", json.dumps({
                            "type": "RECALL",
                            "message_id": message_id,
                            "receiver_id": data.get("receiver_id")
                        }))

                elif action == "status_update":
                    message_id = data.get("message_id")
                    new_status = data.get("status")
                    await messaging_service.update_message_status(message_id, new_status)
                    # No broadcast needed usually for status unless we want real-time read ticks

                elif action == "typing":
                    receiver_id = data.get("receiver_id")
                    if receiver_id:
                        redis_client.publish(
                            "chat_events",
                            json.dumps(
                                {
                                    "type": "TYPING",
                                    "receiver_id": receiver_id,
                                    "sender_id": user_id,
                                    "is_typing": bool(data.get("is_typing", True)),
                                }
                            ),
                        )

                elif action == "presence_subscribe":
                    target_id = data.get("target_id")
                    if target_id:
                        manager.watch_presence(user_id, target_id)
                        is_online = redis_client.get(_presence_key(target_id)) == "online"
                        last_seen = None if is_online else redis_client.get(_last_seen_key(target_id))
                        await manager.send_personal_message(
                            {
                                "type": "PRESENCE",
                                "user_id": target_id,
                                "is_online": is_online,
                                "last_seen": last_seen,
                            },
                            user_id,
                        )

                elif action == "ping":
                    redis_client.set(_presence_key(user_id), "online", ex=settings.PRESENCE_TTL_SECONDS)

        except WebSocketDisconnect:
            manager.disconnect(user_id)
            await manager.broadcast_presence(
                user_id,
                is_online=False,
                last_seen=redis_client.get(_last_seen_key(user_id)),
            )
        except Exception as e:
            print(f"WS Error: {e}")
            manager.disconnect(user_id)
            await manager.broadcast_presence(
                user_id,
                is_online=False,
                last_seen=redis_client.get(_last_seen_key(user_id)),
            )
