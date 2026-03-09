import asyncio
from fastapi import FastAPI
from sqlalchemy import text
from src.core.config import settings
from src.core.database import engine, Base
from src.api.search import router as search_router
from src.services.index_worker import index_worker

app = FastAPI(title=settings.PROJECT_NAME, version=settings.PROJECT_VERSION)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE message_index ADD COLUMN IF NOT EXISTS receiver_id UUID"))
        await conn.execute(text("ALTER TABLE message_index ADD COLUMN IF NOT EXISTS message_type VARCHAR(50) DEFAULT 'text'"))
        await conn.execute(text("ALTER TABLE message_index ADD COLUMN IF NOT EXISTS has_link BOOLEAN DEFAULT FALSE"))
        await conn.execute(text("ALTER TABLE message_index ADD COLUMN IF NOT EXISTS is_view_once BOOLEAN DEFAULT FALSE"))
        await conn.execute(text("ALTER TABLE message_index ADD COLUMN IF NOT EXISTS file_extension VARCHAR(20)"))
        await conn.execute(text("ALTER TABLE message_index ADD COLUMN IF NOT EXISTS storage_path VARCHAR(512)"))
        await conn.execute(text("ALTER TABLE message_index ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP"))
        await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_message_index_sender_receiver ON message_index (sender_id, receiver_id)"))
        await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_message_index_created_at ON message_index (created_at)"))
        await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_message_index_format ON message_index (file_extension)"))
    asyncio.create_task(index_worker())

app.include_router(search_router)

@app.get("/search/health")
async def health():
    return {"status": "Search Service is active", "version": settings.PROJECT_VERSION}
