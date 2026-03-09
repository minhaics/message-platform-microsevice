import asyncio
from fastapi import FastAPI
from sqlalchemy import text
from src.core.config import settings
from src.core.database import engine, Base
from src.api.user import router as user_router
from src.services.grpc_server import serve_grpc
from src.services.profile_sync_worker import profile_sync_worker
from src.services.saga_worker import social_cleanup_worker

app = FastAPI(title=settings.PROJECT_NAME, version=settings.PROJECT_VERSION)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20)"))
        await conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_phone_number "
                "ON profiles (phone_number) WHERE phone_number IS NOT NULL"
            )
        )
    # Start tasks
    asyncio.create_task(serve_grpc())
    asyncio.create_task(profile_sync_worker())
    asyncio.create_task(social_cleanup_worker())

app.include_router(user_router)

@app.get("/user/health")
async def health():
    return {"status": "User Service is alive", "grpc": "Active"}
