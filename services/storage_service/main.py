from fastapi import FastAPI, Depends, HTTPException, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import uuid
import os

from database import engine, Base, get_db, FileMetadata
import minio_client

app = FastAPI(title="Messenger Storage Service", version="1.0.0")

@app.on_event("startup")
async def startup():
    # 🐘 Create Tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    # 📦 Init MinIO Buckets
    minio_client.init_storage()

# 🔼 1. Request Upload URL (Direct to MinIO)
@app.get("/storage/upload-url")
async def get_upload_params(
    filename: str, 
    content_type: str,
    user_id: str = Header(None, alias="X-User-ID")
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing identity.")

    # Create a unique path in S3: user_id/uuid_filename
    file_id = str(uuid.uuid4())
    storage_path = f"{user_id}/{file_id}_{filename}"
    
    upload_url = minio_client.get_presigned_upload_url(storage_path)
    
    return {
        "upload_url": upload_url,
        "file_id": file_id,
        "storage_path": storage_path
    }

# ✅ 2. Confirm Upload & Save Metadata
@app.post("/storage/confirm")
async def confirm_upload(
    file_info: dict,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    new_file = FileMetadata(
        owner_id=uuid.UUID(user_id),
        original_name=file_info.get("filename"),
        storage_path=file_info.get("storage_path"),
        content_type=file_info.get("content_type"),
        file_size=file_info.get("size")
    )
    db.add(new_file)
    await db.commit()
    return {"message": "File metadata saved successfully."}

# 🔍 3. Get View URL
@app.get("/storage/file/{file_id}")
async def get_file_url(file_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(FileMetadata).filter(FileMetadata.id == uuid.UUID(file_id)))
    file = res.scalar_one_or_none()
    if not file:
        raise HTTPException(status_code=404, detail="File not found.")
    
    download_url = minio_client.get_presigned_download_url(file.storage_path)
    return {
        "url": download_url,
        "metadata": {
            "name": file.original_name,
            "type": file.content_type,
            "size": file.file_size
        }
    }

# 🏥 Health Check
@app.get("/storage/health")
async def health():
    return {"status": "Storage Service is alive"}
