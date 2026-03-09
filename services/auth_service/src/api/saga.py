import json
import uuid
import aio_pika
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from src.core.config import settings
from src.core.database import get_db
from src.models.user import User

router = APIRouter(prefix="/auth/maintenance", tags=["Resilience"])

async def emit_saga_event(routing_key: str, payload: dict):
    """Notify other services about the distributed transaction step."""
    try:
        connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
        async with connection:
            channel = await connection.channel()
            exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
            
            message = aio_pika.Message(
                body=json.dumps(payload).encode(),
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT
            )
            await exchange.publish(message, routing_key=routing_key)
    except Exception as e:
        print(f"❌ Saga Event Publish Error: {e}")

@router.delete("/delete-account")
async def start_delete_saga(
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    """
    SAGA STEP 1: AUTH SERVICE (Initiator)
    - Mark user as 'is_active = False' (Pending Deletion).
    - Revoke all tokens in Redis.
    - Publish SAGA event.
    """
    if not user_id: raise HTTPException(status_code=401)
    
    uid = uuid.UUID(user_id)
    res = await db.execute(select(User).filter(User.id == uid))
    user = res.scalar_one_or_none()
    
    if not user: raise HTTPException(status_code=404)
    
    # Soft delete (Industry Standard for Saga Initiators)
    user.is_active = False
    user.token_version += 1 # Invalidate sessions
    await db.commit()
    
    # 📢 EMIT SAGA START
    await emit_saga_event("saga.account.deletion.started", {
        "user_id": user_id,
        "transaction_id": str(uuid.uuid4()),
        "reason": "USER_REQUESTED"
    })
    
    return {"status": "SUCCESS", "message": "Quy trình xóa tài khoản đã bắt đầu. Dữ liệu của bạn sẽ được dọn dẹp trong giây lát."}
