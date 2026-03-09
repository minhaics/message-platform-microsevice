import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import desc, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from src.core.database import get_db
from src.models.search import MessageIndex

router = APIRouter(prefix="/search", tags=["Intelligence"])


def _parse_user_uuid(user_id: Optional[str]) -> uuid.UUID:
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing user identity.")
    try:
        return uuid.UUID(user_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid user id format.") from exc


@router.get("/messages")
async def search_messages(
    q: str,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    uid = _parse_user_uuid(user_id)
    keyword = (q or "").strip()
    if len(keyword) < 2:
        raise HTTPException(status_code=422, detail="Search query must have at least 2 characters.")

    res = await db.execute(
        select(MessageIndex).filter(
            MessageIndex.content.ilike(f"%{keyword}%"),
            or_(MessageIndex.sender_id == uid, MessageIndex.receiver_id == uid),
        ).order_by(desc(MessageIndex.created_at)).limit(100)
    )
    rows = res.scalars().all()
    return [
        {
            "id": str(row.id),
            "sender_id": str(row.sender_id) if row.sender_id else None,
            "receiver_id": str(row.receiver_id) if row.receiver_id else None,
            "content": row.content,
            "message_type": row.message_type,
            "created_at": row.created_at.isoformat() if row.created_at else None,
            "has_media": row.has_media,
            "has_link": row.has_link,
            "is_view_once": row.is_view_once,
            "file_extension": row.file_extension,
            "storage_path": row.storage_path,
        }
        for row in rows
    ]


@router.get("/cloud")
async def get_cloud(
    category: str = Query(default="all"),
    file_format: Optional[str] = Query(default=None, alias="format"),
    q: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=300),
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    uid = _parse_user_uuid(user_id)

    query = select(MessageIndex).filter(
        or_(MessageIndex.sender_id == uid, MessageIndex.receiver_id == uid),
    )

    normalized_category = category.lower().strip()
    if normalized_category == "media":
        query = query.filter(MessageIndex.has_media.is_(True))
    elif normalized_category == "links":
        query = query.filter(MessageIndex.has_link.is_(True))
    elif normalized_category == "files":
        query = query.filter(MessageIndex.message_type.in_(["file", "voice"]))
    elif normalized_category == "music":
        query = query.filter(MessageIndex.file_extension.in_(["mp3", "wav", "flac", "aac", "ogg", "m4a"]))
    elif normalized_category != "all":
        raise HTTPException(status_code=422, detail="Invalid category.")

    if file_format:
        normalized_format = file_format.lower().strip().lstrip(".")
        query = query.filter(MessageIndex.file_extension == normalized_format)

    if q:
        keyword = q.strip()
        if keyword:
            query = query.filter(MessageIndex.content.ilike(f"%{keyword}%"))

    res = await db.execute(query.order_by(desc(MessageIndex.created_at)).limit(limit))
    rows = res.scalars().all()

    items = []
    for row in rows:
        items.append(
            {
                "id": str(row.id),
                "sender_id": str(row.sender_id) if row.sender_id else None,
                "receiver_id": str(row.receiver_id) if row.receiver_id else None,
                "content": row.content,
                "message_type": row.message_type,
                "has_media": row.has_media,
                "has_link": row.has_link,
                "is_view_once": row.is_view_once,
                "file_extension": row.file_extension,
                "storage_path": row.storage_path,
                "created_at": row.created_at.isoformat() if row.created_at else None,
            }
        )

    return {
        "category": normalized_category,
        "total": len(items),
        "items": items,
    }


@router.get("/media")
async def get_media_cloud(
    media_type: str = "image",
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    # Backward-compatible alias for existing frontend paths.
    normalized = media_type.lower().strip()
    if normalized in {"image", "video", "all"}:
        return await get_cloud(category="media", file_format=None, user_id=user_id, db=db)
    return await get_cloud(category="media", file_format=normalized, user_id=user_id, db=db)
