import asyncio
import json
import re
import uuid
from datetime import datetime

import aio_pika
from sqlalchemy import text

from src.core.config import settings
from src.core.database import async_session


_FILE_PATTERN = re.compile(r"^FILE:(?P<name>[^|]+)\|(?P<path>.+)$")
_LINK_PATTERN = re.compile(r"https?://[^\s]+", re.IGNORECASE)


def _extract_file_payload(content: str) -> tuple[str | None, str | None]:
    match = _FILE_PATTERN.match(content or "")
    if not match:
        return None, None
    filename = (match.group("name") or "").strip()
    storage_path = (match.group("path") or "").strip()
    extension = None
    if "." in filename:
        extension = filename.rsplit(".", 1)[1].lower()
    return extension, storage_path


def _to_uuid(raw: str | None) -> str | None:
    if not raw:
        return None
    try:
        return str(uuid.UUID(raw))
    except ValueError:
        return None


async def _upsert_message_index(payload: dict) -> None:
    sender_id = _to_uuid(payload.get("sender_id"))
    receiver_id = _to_uuid(payload.get("receiver_id"))
    message_id = _to_uuid(payload.get("id"))
    if not (sender_id and receiver_id and message_id):
        return

    content = str(payload.get("content") or "")
    message_type = str(payload.get("message_type") or "text").lower()
    file_extension, storage_path = _extract_file_payload(content)
    has_media = message_type in {"image", "video", "file", "voice"} or content.startswith("FILE:")
    has_link = bool(_LINK_PATTERN.search(content))
    is_view_once = bool(payload.get("is_view_once", False))
    created_at = payload.get("created_at")

    created_at_ts = None
    if created_at:
        try:
            created_at_ts = datetime.fromisoformat(str(created_at).replace("Z", "+00:00"))
        except ValueError:
            created_at_ts = None

    async with async_session() as session:
        await session.execute(
            text(
                """
                INSERT INTO message_index (
                    id, original_id, sender_id, receiver_id, content, message_type,
                    has_media, has_link, is_view_once, file_extension, storage_path, created_at
                )
                VALUES (
                    :id, :original_id, :sender_id, :receiver_id, :content, :message_type,
                    :has_media, :has_link, :is_view_once, :file_extension, :storage_path,
                    COALESCE(:created_at, NOW())
                )
                ON CONFLICT (id) DO UPDATE
                SET content = EXCLUDED.content,
                    message_type = EXCLUDED.message_type,
                    has_media = EXCLUDED.has_media,
                    has_link = EXCLUDED.has_link,
                    is_view_once = EXCLUDED.is_view_once,
                    file_extension = EXCLUDED.file_extension,
                    storage_path = EXCLUDED.storage_path,
                    updated_at = NOW()
                """
            ),
            {
                "id": message_id,
                "original_id": message_id,
                "sender_id": sender_id,
                "receiver_id": receiver_id,
                "content": content,
                "message_type": message_type,
                "has_media": has_media,
                "has_link": has_link,
                "is_view_once": is_view_once,
                "file_extension": file_extension,
                "storage_path": storage_path,
                "created_at": created_at_ts,
            },
        )
        await session.commit()


async def _cleanup_user_index(user_id: str) -> None:
    parsed_user = _to_uuid(user_id)
    if not parsed_user:
        return
    async with async_session() as session:
        await session.execute(
            text(
                "DELETE FROM message_index "
                "WHERE sender_id = :user_id OR receiver_id = :user_id"
            ),
            {"user_id": parsed_user},
        )
        await session.commit()


async def index_worker() -> None:
    while True:
        try:
            connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            async with connection:
                channel = await connection.channel()
                exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
                queue = await channel.declare_queue("search_service_index", durable=True)
                await queue.bind(exchange, routing_key="search.index.message")
                await queue.bind(exchange, routing_key="saga.account.deletion.started")

                print("👂 Search Service Worker: listening for indexing events...")
                async with queue.iterator() as queue_iter:
                    async for message in queue_iter:
                        async with message.process():
                            payload = json.loads(message.body)
                            if message.routing_key == "search.index.message":
                                await _upsert_message_index(payload)
                            elif message.routing_key == "saga.account.deletion.started":
                                await _cleanup_user_index(payload.get("user_id", ""))
        except Exception as exc:
            print(f"❌ Search Worker Error: {exc}")
            await asyncio.sleep(5)
