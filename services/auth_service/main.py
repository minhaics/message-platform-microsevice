from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from sqlalchemy import text
from src.core.config import settings
from src.core.database import engine, Base
from src.api.auth import router as auth_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    # Senior Note: In production we use Alembic for migrations.
    # This is a fallback to ensure tables exist.
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20)"))
        await conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_users_phone_number "
                "ON users (phone_number) WHERE phone_number IS NOT NULL"
            )
        )

from src.api.saga import router as saga_router

app.include_router(auth_router)
app.include_router(saga_router)

@app.get("/auth/health")
async def health():
    return {
        "status": "Auth Service is alive", 
        "timestamp": datetime.now(),
        "version": settings.PROJECT_VERSION
    }
