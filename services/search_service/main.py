from fastapi import FastAPI, Depends, HTTPException, Header
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.future import select
from sqlalchemy import Column, String, DateTime, Text, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import declarative_base
import os
import uuid
from typing import List

app = FastAPI(title="Messenger Search Service", version="1.0.0")

# 🐘 DB Config for Search Index (Simulated)
DB_USER = os.getenv("DB_USER", "admin")
DB_PASS = os.getenv("DB_PASSWORD", "admin_password")
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5433")
DB_NAME = os.getenv("SEARCH_DB_NAME", "search_db")

DATABASE_URL = f"postgresql+asyncpg://{DB_USER}:{DB_PASS}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

class MessageIndex(Base):
    __tablename__ = "message_index"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    original_id = Column(UUID(as_uuid=True), index=True)
    sender_id = Column(UUID(as_uuid=True), index=True)
    content = Column(Text, index=True)
    has_media = Column(Boolean, default=False)
    created_at = Column(DateTime)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

async def get_db():
    async with async_session() as session:
        yield session
        await session.commit()

# 🔍 Global Search API
@app.get("/search/messages")
async def search_messages(
    q: str, 
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    """Search for messages containing the keyword 'q'."""
    # Senior Note: In real production, this would use FTS (Full Text Search) or ElasticSearch.
    # For now, we simulate with ILIKE on the Index table.
    # We should only search messages where current user is sender or receiver (Simplified index here).
    from sqlalchemy import or_
    res = await db.execute(
        select(MessageIndex).filter(
            MessageIndex.content.ilike(f"%{q}%")
        )
    )
    return res.scalars().all()

# 📸 Filter Media (Smart Cloud Mode)
@app.get("/search/media")
async def get_media_cloud(
    media_type: str = "image", 
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    """Filter all media/files from chat history."""
    # Simulated: Search index would have pointers to media files
    return {"message": f"Filtering all {media_type} from your cloud...", "results": []}

@app.get("/search/health")
async def health():
    return {"status": "Search Service is active"}
