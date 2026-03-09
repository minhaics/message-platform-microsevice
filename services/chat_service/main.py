import asyncio
from fastapi import FastAPI
from sqlalchemy import text
from src.core.config import settings
from src.core.database import engine, Base
from src.api.chat import router as chat_ws_router, redis_listener
from src.api.history import router as history_router
from src.services.saga_worker import chat_cleanup_worker

app = FastAPI(title=settings.PROJECT_NAME, version=settings.PROJECT_VERSION)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS message_type VARCHAR(50) DEFAULT 'text'"))
        await conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_id UUID"))
        await conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'sent'"))
        await conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_recalled BOOLEAN DEFAULT FALSE"))
        await conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP"))
        await conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_view_once BOOLEAN DEFAULT FALSE"))
        await conn.execute(text("ALTER TABLE messages ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMP"))
        await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_messages_view_once ON messages (is_view_once, viewed_at)"))
    asyncio.create_task(redis_listener())
    asyncio.create_task(chat_cleanup_worker())

app.include_router(chat_ws_router)
app.include_router(history_router)
