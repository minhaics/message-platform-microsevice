from fastapi import FastAPI, Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
import uuid
import os
import json
import aio_pika

from database import engine, Base, get_db
import models

app = FastAPI(title="Messenger User Service", version="1.0.0")

# 🐇 RabbitMQ Connection Wrapper
RABBITMQ_URL = os.getenv("RABBITMQ_URL", "amqp://guest:guest@localhost:5672/")

async def emit_event(routing_key: str, payload: dict):
    """Publish a system-wide event via RabbitMQ."""
    try:
        connection = await aio_pika.connect_robust(RABBITMQ_URL)
        async with connection:
            channel = await connection.channel()
            exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
            
            message = aio_pika.Message(
                body=json.dumps(payload).encode(),
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT
            )
            await exchange.publish(message, routing_key=routing_key)
    except Exception as e:
        print(f"❌ RabbitMQ Publish Error: {e}")

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

# 🔍 Search Users
@app.get("/user/search")
async def search_users(q: str, db: AsyncSession = Depends(get_db)):
    """Search users by username (Partial match)."""
    res = await db.execute(select(models.Profile).filter(models.Profile.username.ilike(f"%{q}%")))
    return res.scalars().all()

@app.get("/user/profile/{user_id}")
async def get_profile(user_id: str, db: AsyncSession = Depends(get_db)):
    """Get full profile by ID."""
    res = await db.execute(select(models.Profile).filter(models.Profile.id == uuid.UUID(user_id)))
    profile = res.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

# 🤝 Send Friend Request
@app.post("/user/friend/request")
async def send_friend_request(
    friend_id: str, 
    user_id: str = Header(None, alias="X-User-ID"), 
    db: AsyncSession = Depends(get_db)
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing User ID.")
    
    # Pre-check: Avoid self-friending
    if user_id == friend_id:
        raise HTTPException(status_code=400, detail="Cant friend yourself.")

    new_request = models.Friendship(
        requestor_id=uuid.UUID(user_id),
        receiver_id=uuid.UUID(friend_id)
    )
    db.add(new_request)
    try:
        await db.commit()
    except:
        raise HTTPException(status_code=400, detail="Request already exists.")
    
    # 🐇 TRIGGER NOTIFICATION EVENT
    await emit_event("notify.friend_request", {
        "type": "FRIEND_REQUEST",
        "receiver_id": friend_id,
        "sender_id": user_id,
        "message": f"User {user_id} wants to be your friend!"
    })

    return {"message": "Friend request sent."}

# ✅ Accept Friend Request
@app.post("/user/friend/accept")
async def accept_request(
    requestor_id: str, 
    user_id: str = Header(None, alias="X-User-ID"), 
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(select(models.Friendship).filter(
        (models.Friendship.requestor_id == uuid.UUID(requestor_id)) &
        (models.Friendship.receiver_id == uuid.UUID(user_id))
    ))
    friendship = res.scalar_one_or_none()
    if not friendship:
        raise HTTPException(status_code=404, detail="Request not found.")
    
    friendship.status = models.FriendshipStatus.ACCEPTED
    await db.commit()
    return {"message": "Now friends!"}

# 👤 Internal: Sync Profile (Called by Auth or FE)
@app.post("/user/sync-profile")
async def sync_profile(
    user_data: dict, 
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    """Ensure user exists in User Service DB."""
    uid = uuid.UUID(user_id or user_data.get("id"))
    res = await db.execute(select(models.Profile).filter(models.Profile.id == uid))
    profile = res.scalar_one_or_none()
    
    if not profile:
        profile = models.Profile(
            id=uid,
            username=user_data.get("username"),
            display_name=user_data.get("username")
        )
        db.add(profile)
        await db.commit()
    
    return profile

# 🏥 Health Check
@app.get("/user/health")
async def health():
    return {"status": "User Service is alive"}
