import asyncio
import json
import uuid

import aio_pika
from sqlalchemy.future import select

from src.core.config import settings
from src.core.database import async_session
from src.models.user import Profile


async def profile_sync_worker():
    while True:
        try:
            connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            async with connection:
                channel = await connection.channel()
                exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
                queue = await channel.declare_queue("user_service_profile_sync", durable=True)
                await queue.bind(exchange, routing_key="user.profile.sync")

                print("👂 User Service Profile Sync Worker: Listening for profile sync events...")
                async with queue.iterator() as queue_iter:
                    async for message in queue_iter:
                        async with message.process():
                            payload = json.loads(message.body)
                            user_id = payload.get("id")
                            username = payload.get("username")
                            if not user_id or not username:
                                continue

                            uid = uuid.UUID(user_id)
                            async with async_session() as session:
                                res = await session.execute(select(Profile).filter(Profile.id == uid))
                                profile = res.scalar_one_or_none()

                                if profile is None:
                                    profile = Profile(
                                        id=uid,
                                        username=username,
                                        phone_number=payload.get("phone_number"),
                                        display_name=payload.get("display_name") or username,
                                        bio=payload.get("bio"),
                                        avatar_url=payload.get("avatar_url"),
                                        is_public=payload.get("is_public", True),
                                    )
                                    session.add(profile)
                                else:
                                    profile.username = username
                                    if payload.get("phone_number") is not None:
                                        profile.phone_number = payload["phone_number"]
                                    if payload.get("display_name") is not None:
                                        profile.display_name = payload["display_name"]
                                    if payload.get("bio") is not None:
                                        profile.bio = payload["bio"]
                                    if payload.get("avatar_url") is not None:
                                        profile.avatar_url = payload["avatar_url"]
                                    if payload.get("is_public") is not None:
                                        profile.is_public = payload["is_public"]

                                await session.commit()
        except Exception as exc:
            print(f"❌ User Profile Sync Worker Error: {exc}")
            await asyncio.sleep(5)
