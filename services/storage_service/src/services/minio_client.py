from minio import Minio
from datetime import timedelta
from src.core.config import settings

def _normalize_endpoint(endpoint: str) -> str:
    return endpoint.replace("http://", "").replace("https://", "")

# 🧊 Init MinIO Client
client = Minio(
    _normalize_endpoint(settings.MINIO_ENDPOINT),
    access_key=settings.MINIO_ACCESS_KEY,
    secret_key=settings.MINIO_SECRET_KEY,
    secure=settings.MINIO_SECURE
)

def init_storage():
    if not client.bucket_exists(settings.BUCKET_NAME):
        client.make_bucket(settings.BUCKET_NAME)
        print(f"✅ Created bucket: {settings.BUCKET_NAME}")

def get_presigned_upload_url(object_name: str, expires: int = 3600):
    url = client.presigned_put_object(settings.BUCKET_NAME, object_name, expires=timedelta(seconds=expires))
    if settings.MINIO_ENDPOINT != settings.MINIO_PUBLIC_ENDPOINT:
        url = url.replace(settings.MINIO_ENDPOINT, settings.MINIO_PUBLIC_ENDPOINT)
    return url

def get_presigned_download_url(object_name: str, expires: int = 3600):
    url = client.presigned_get_object(settings.BUCKET_NAME, object_name, expires=timedelta(seconds=expires))
    if settings.MINIO_ENDPOINT != settings.MINIO_PUBLIC_ENDPOINT:
        url = url.replace(settings.MINIO_ENDPOINT, settings.MINIO_PUBLIC_ENDPOINT)
    return url

def remove_object_if_exists(object_name: str) -> None:
    try:
        client.remove_object(settings.BUCKET_NAME, object_name)
    except Exception:
        # Object may already be removed by previous retries.
        pass
