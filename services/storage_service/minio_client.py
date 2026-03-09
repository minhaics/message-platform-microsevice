import os
from minio import Minio
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

# 📦 MinIO Configuration
MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT", "localhost:9000")
MINIO_PUBLIC_ENDPOINT = os.getenv("MINIO_PUBLIC_ENDPOINT", "localhost:9000")
MINIO_ACCESS_KEY = os.getenv("MINIO_ACCESS_KEY", "minioadmin")
MINIO_SECRET_KEY = os.getenv("MINIO_SECRET_KEY", "minioadmin_password")
BUCKET_NAME = "messenger-uploads"

# 🧊 Init MinIO Client
client = Minio(
    MINIO_ENDPOINT.replace("http://", "").replace("https://", ""),
    access_key=MINIO_ACCESS_KEY,
    secret_key=MINIO_SECRET_KEY,
    secure=False # Set to True in production with SSL
)

# 🛠️ Bootstrap: Ensure Bucket Exists
def init_storage():
    if not client.bucket_exists(BUCKET_NAME):
        client.make_bucket(BUCKET_NAME)
        print(f"✅ Created bucket: {BUCKET_NAME}")

def get_presigned_upload_url(object_name: str, expires: int = 3600):
    """Generate a URL for the client to PUT the file directly."""
    url = client.presigned_put_object(BUCKET_NAME, object_name, expires=timedelta(seconds=expires))
    # 🔌 Swap internal endpoint with Public endpoint if they differ
    if MINIO_ENDPOINT != MINIO_PUBLIC_ENDPOINT:
        url = url.replace(MINIO_ENDPOINT, MINIO_PUBLIC_ENDPOINT)
    return url

def get_presigned_download_url(object_name: str, expires: int = 3600):
    """Generate a temporary URL to view the file."""
    url = client.presigned_get_object(BUCKET_NAME, object_name, expires=timedelta(seconds=expires))
    # 🔌 Swap internal endpoint with Public endpoint if they differ
    if MINIO_ENDPOINT != MINIO_PUBLIC_ENDPOINT:
        url = url.replace(MINIO_ENDPOINT, MINIO_PUBLIC_ENDPOINT)
    return url
