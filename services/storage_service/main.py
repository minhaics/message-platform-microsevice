import asyncio
from fastapi import FastAPI
from sqlalchemy import text
from src.core.config import settings
from src.core.database import engine, Base
from src.api.storage import router as storage_router
from src.services import minio_client
from src.services.saga_worker import storage_cleanup_worker

app = FastAPI(title=settings.PROJECT_NAME, version=settings.PROJECT_VERSION)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE files ADD COLUMN IF NOT EXISTS category VARCHAR(20) DEFAULT 'files'"))
        await conn.execute(text("ALTER TABLE files ADD COLUMN IF NOT EXISTS file_extension VARCHAR(20)"))
        await conn.execute(text("ALTER TABLE files ADD COLUMN IF NOT EXISTS is_view_once BOOLEAN DEFAULT FALSE"))
        await conn.execute(text("ALTER TABLE files ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP"))
        await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_files_owner_category ON files (owner_id, category)"))
        await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_files_extension ON files (file_extension)"))
    minio_client.init_storage()
    asyncio.create_task(storage_cleanup_worker())

app.include_router(storage_router)

@app.get("/storage/health")
async def health():
    return {"status": "Storage Service is alive", "version": settings.PROJECT_VERSION}
