import uuid
import redis
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from src.models.chat import Message, Reaction, MessageStatus

class MessagingService:
    def __init__(self, db: AsyncSession, redis_client: redis.Redis):
        self.db = db
        self.redis = redis_client

    async def save_message(
        self,
        sender_id: str,
        receiver_id: str,
        content: str,
        msg_type: str = "text",
        reply_to_id: str = None,
        view_once: bool = False,
    ) -> Message:
        new_msg = Message(
            sender_id=uuid.UUID(sender_id),
            receiver_id=uuid.UUID(receiver_id) if receiver_id != "my-cloud" else uuid.UUID(sender_id),
            content=content,
            message_type=msg_type,
            reply_to_id=uuid.UUID(reply_to_id) if reply_to_id else None,
            status=MessageStatus.SENT,
            is_view_once=view_once,
        )
        self.db.add(new_msg)
        await self.db.commit()
        await self.db.refresh(new_msg)
        return new_msg

    async def add_reaction(self, message_id: str, user_id: str, emoji: str):
        # Check if already reacted
        res = await self.db.execute(select(Reaction).filter(
            Reaction.message_id == uuid.UUID(message_id),
            Reaction.user_id == uuid.UUID(user_id)
        ))
        existing = res.scalar_one_or_none()
        if existing:
            if existing.emoji == emoji:
                await self.db.delete(existing)
            else:
                existing.emoji = emoji
        else:
            new_reaction = Reaction(
                message_id=uuid.UUID(message_id),
                user_id=uuid.UUID(user_id),
                emoji=emoji
            )
            self.db.add(new_reaction)
        await self.db.commit()

    async def recall_message(self, message_id: str, user_id: str):
        res = await self.db.execute(select(Message).filter(Message.id == uuid.UUID(message_id)))
        message = res.scalar_one_or_none()
        if message and str(message.sender_id) == user_id:
            message.is_recalled = True
            await self.db.commit()
            return True
        return False

    async def update_message_status(self, message_id: str, status: str):
        res = await self.db.execute(select(Message).filter(Message.id == uuid.UUID(message_id)))
        message = res.scalar_one_or_none()
        if message:
            message.status = status
            await self.db.commit()

    async def open_view_once_message(self, message_id: str, viewer_id: str) -> dict:
        message_res = await self.db.execute(
            select(Message).filter(Message.id == uuid.UUID(message_id))
        )
        message = message_res.scalar_one_or_none()
        if message is None:
            raise ValueError("Message not found.")
        if not message.is_view_once:
            raise ValueError("Message is not marked as view-once.")
        if str(message.receiver_id) != viewer_id and str(message.sender_id) != viewer_id:
            raise ValueError("Not allowed to access this message.")
        if message.viewed_at is not None:
            raise ValueError("View-once media was already opened.")
        if not message.content.startswith("FILE:"):
            raise ValueError("Unsupported view-once payload.")

        _, raw = message.content.split("FILE:", 1)
        parts = raw.split("|", 1)
        if len(parts) != 2:
            raise ValueError("Invalid file payload.")
        _, storage_path = parts

        message.viewed_at = datetime.now(timezone.utc)
        await self.db.commit()

        return {
            "message_id": str(message.id),
            "storage_path": storage_path,
            "sender_id": str(message.sender_id),
            "receiver_id": str(message.receiver_id),
            "viewed_at": message.viewed_at.isoformat(),
        }

    @staticmethod
    def _serialize_message(message: Message) -> dict:
        expired_view_once = bool(message.is_view_once and message.viewed_at is not None)
        content = "VIEW_ONCE_EXPIRED" if expired_view_once else message.content
        return {
            "id": str(message.id),
            "sender_id": str(message.sender_id),
            "receiver_id": str(message.receiver_id),
            "content": content,
            "message_type": message.message_type,
            "status": message.status,
            "is_recalled": bool(message.is_recalled),
            "is_view_once": bool(message.is_view_once),
            "viewed_at": message.viewed_at.isoformat() if message.viewed_at else None,
            "created_at": message.created_at.isoformat() if message.created_at else None,
            "updated_at": message.updated_at.isoformat() if message.updated_at else None,
            "reactions": [reaction.emoji for reaction in (message.reactions or [])],
        }

    async def get_history(self, user_id: str, target_id: str, limit: int = 50, offset: int = 0):
        u_id = uuid.UUID(user_id)
        if target_id == "my-cloud":
            query = select(Message).filter(
                Message.sender_id == u_id, 
                Message.receiver_id == u_id
            ).options(selectinload(Message.reactions)).order_by(Message.created_at.desc())
        else:
            t_id = uuid.UUID(target_id)
            query = select(Message).filter(
                ((Message.sender_id == u_id) & (Message.receiver_id == t_id)) |
                ((Message.sender_id == t_id) & (Message.receiver_id == u_id))
            ).options(selectinload(Message.reactions)).order_by(Message.created_at.desc())
        
        query = query.limit(limit).offset(offset)
        res = await self.db.execute(query)
        messages = res.scalars().all()
        return [self._serialize_message(message) for message in messages]
