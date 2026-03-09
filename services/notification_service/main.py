import asyncio
from fastapi import FastAPI
from src.core.config import settings
from src.api.notification import router as notification_router
from src.services.worker import rabbit_consumer

app = FastAPI(title=settings.PROJECT_NAME, version=settings.PROJECT_VERSION)

@app.on_event("startup")
async def startup():
    asyncio.create_task(rabbit_consumer())

app.include_router(notification_router)

@app.get("/notification/health")
async def health():
    return {"status": "Notification Service is active"}
