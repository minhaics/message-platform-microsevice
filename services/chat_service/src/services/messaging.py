import json
import uuid
import redis
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from src.models.chat import Message, Reaction, MessageStatus, MessageType
from src.core.config import settings

class MessagingService:
    def __init__(self, db: AsyncSession, redis_client: redis.Redis):
        self.db = db
        self.redis = redis_client

    async def save_message(self, sender_id: str, receiver_id: str, content: str, msg_type: str = "text", reply_to_id: str = None) -> Message:
        new_msg = Message(
            sender_id=uuid.UUID(sender_id),
            receiver_id=uuid.UUID(receiver_id) if receiver_id != "my-cloud" else uuid.UUID(sender_id),
            content=content,
            message_type=msg_type,
            reply_to_id=uuid.UUID(reply_to_id) if reply_to_id else None,
            status=MessageStatus.SENT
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
        return res.scalars().all()
