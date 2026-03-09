import mimetypes
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Header, Query, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from src.core.database import get_db
from src.models.storage import FileMetadata
from src.services import minio_client

router = APIRouter(prefix="/storage", tags=["Storage"])


IMAGE_MIME_PREFIX = "image/"
VIDEO_MIME_PREFIX = "video/"
AUDIO_MIME_PREFIX = "audio/"

MUSIC_EXTENSIONS = {"mp3", "wav", "flac", "aac", "ogg", "m4a"}


class ConfirmUploadRequest(BaseModel):
    filename: str = Field(..., min_length=1, max_length=255)
    storage_path: str = Field(..., min_length=5, max_length=512)
    content_type: Optional[str] = None
    size: Optional[int] = Field(default=None, ge=0)
    is_view_once: bool = False


def _parse_user_uuid(user_id: Optional[str]) -> uuid.UUID:
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing identity.")
    try:
        return uuid.UUID(user_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid user id format.") from exc


def _infer_category(content_type: Optional[str], filename: str) -> tuple[str, Optional[str], str]:
    guessed_type = (content_type or mimetypes.guess_type(filename)[0] or "").lower()
    ext = filename.rsplit(".", 1)[1].lower() if "." in filename else None
    normalized_ext = ext or "unknown"

    if guessed_type.startswith(IMAGE_MIME_PREFIX) or guessed_type.startswith(VIDEO_MIME_PREFIX):
        return "media", ext, guessed_type
    if guessed_type.startswith(AUDIO_MIME_PREFIX) or (ext and ext in MUSIC_EXTENSIONS):
        return "music", ext, guessed_type
    return "files", ext, guessed_type


@router.get("/upload-url")
async def get_upload_params(
    filename: str,
    content_type: str,
    user_id: str = Header(None, alias="X-User-ID"),
):
    uid = _parse_user_uuid(user_id)
    if not filename.strip():
        raise HTTPException(status_code=422, detail="Filename is required.")

    file_id = str(uuid.uuid4())
    storage_path = f"{uid}/{file_id}_{filename.strip()}"
    upload_url = minio_client.get_presigned_upload_url(storage_path)

    return {
        "upload_url": upload_url,
        "file_id": file_id,
        "storage_path": storage_path,
        "content_type": content_type,
    }


@router.post("/confirm")
async def confirm_upload(
    file_info: ConfirmUploadRequest,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    uid = _parse_user_uuid(user_id)
    if not file_info.storage_path.startswith(f"{uid}/"):
        raise HTTPException(status_code=403, detail="Storage path does not belong to authenticated user.")

    category, extension, normalized_content_type = _infer_category(file_info.content_type, file_info.filename)

    res = await db.execute(select(FileMetadata).filter(FileMetadata.storage_path == file_info.storage_path))
    existing = res.scalar_one_or_none()
    if existing is None:
        existing = FileMetadata(
            owner_id=uid,
            original_name=file_info.filename,
            storage_path=file_info.storage_path,
            content_type=normalized_content_type or file_info.content_type,
            file_size=file_info.size,
            category=category,
            file_extension=extension,
            is_view_once=file_info.is_view_once,
            deleted_at=None,
        )
        db.add(existing)
    else:
        if existing.owner_id != uid:
            raise HTTPException(status_code=403, detail="This object is owned by another user.")
        existing.original_name = file_info.filename
        existing.content_type = normalized_content_type or file_info.content_type
        existing.file_size = file_info.size
        existing.category = category
        existing.file_extension = extension
        existing.is_view_once = file_info.is_view_once
        existing.deleted_at = None

    await db.commit()
    await db.refresh(existing)
    return {
        "message": "File metadata saved successfully.",
        "file_id": str(existing.id),
        "category": existing.category,
        "file_extension": existing.file_extension,
    }


@router.get("/file/{file_id}")
async def get_file_url(
    file_id: str,
    db: AsyncSession = Depends(get_db),
):
    try:
        file_uuid = uuid.UUID(file_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid file id format.") from exc

    res = await db.execute(select(FileMetadata).filter(FileMetadata.id == file_uuid))
    file = res.scalar_one_or_none()
    if not file or file.deleted_at is not None:
        raise HTTPException(status_code=404, detail="File not found.")

    download_url = minio_client.get_presigned_download_url(file.storage_path)
    return {
        "url": download_url,
        "metadata": {
            "name": file.original_name,
            "type": file.content_type,
            "size": file.file_size,
            "category": file.category,
            "extension": file.file_extension,
            "is_view_once": file.is_view_once,
        },
    }


@router.get("/download")
async def download_file(
    path: str = Query(..., min_length=5),
    expires: int = Query(default=300, ge=30, le=3600),
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    _parse_user_uuid(user_id)
    res = await db.execute(
        select(FileMetadata).filter(
            and_(
                FileMetadata.storage_path == path,
                FileMetadata.deleted_at.is_(None),
            )
        )
    )
    file = res.scalar_one_or_none()
    if file is None:
        raise HTTPException(status_code=404, detail="File metadata not found or already deleted.")

    url = minio_client.get_presigned_download_url(path, expires=expires)
    return RedirectResponse(url=url, status_code=status.HTTP_307_TEMPORARY_REDIRECT)


@router.get("/cloud")
async def get_cloud_files(
    category: str = Query(default="all"),
    file_format: Optional[str] = Query(default=None, alias="format"),
    q: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    uid = _parse_user_uuid(user_id)

    query = select(FileMetadata).filter(
        FileMetadata.owner_id == uid,
        FileMetadata.deleted_at.is_(None),
    )

    normalized_category = category.lower().strip()
    if normalized_category != "all":
        query = query.filter(FileMetadata.category == normalized_category)

    if file_format:
        normalized_format = file_format.lower().strip().lstrip(".")
        query = query.filter(FileMetadata.file_extension == normalized_format)

    if q:
        keyword = q.strip()
        if keyword:
            query = query.filter(FileMetadata.original_name.ilike(f"%{keyword}%"))

    res = await db.execute(query.order_by(desc(FileMetadata.created_at)).limit(limit).offset(offset))
    rows = res.scalars().all()

    items = []
    for row in rows:
        items.append(
            {
                "id": str(row.id),
                "name": row.original_name,
                "path": row.storage_path,
                "content_type": row.content_type,
                "size": row.file_size,
                "category": row.category,
                "extension": row.file_extension,
                "is_view_once": row.is_view_once,
                "created_at": row.created_at.isoformat() if row.created_at else datetime.now(timezone.utc).isoformat(),
                "download_url": f"/storage/download?path={row.storage_path}",
            }
        )

    return {
        "total": len(items),
        "category": normalized_category,
        "items": items,
    }
