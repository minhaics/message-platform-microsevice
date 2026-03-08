from fastapi import FastAPI, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
import uvicorn

app = FastAPI(
    title="Messenger Auth Service",
    description="Microservice for Authentication and Authorization",
    version="0.1.0"
)

# --- 1. Schemas (Pydantic Models) ---
# Django uses 'Model' for DB and Serializer for API. 
# FastAPI uses 'Pydantic' for Schema (API structure) and SQLAlchemy for DB.
class UserBase(BaseModel):
    username: str
    email: str

class UserCreate(UserBase):
    password: str

class UserOut(UserBase):
    id: int
    is_active: bool = True

    class Config:
        from_attributes = True # Allows Pydantic to read from SQLAlchemy objects

# --- 2. Mock Database ---
# We'll use this until we connect Postgres
mock_db = []

# --- 3. Endpoints ---

@app.get("/")
async def root():
    """
    FastAPI uses 'async def' which allows handling thousands of requests concurrently 
    on a single thread (unlike Django's standard synchronous model).
    """
    return {"message": "Welcome to Auth Service"}

@app.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(user: UserCreate):
    """
    FastAPI detects types from Pydantic and automatically:
    - Validates request body
    - Provides Swagger UI (/docs)
    - Serializes response
    """
    new_user = {
        "id": len(mock_db) + 1,
        "username": user.username,
        "email": user.email,
        "is_active": True
    }
    mock_db.append(new_user)
    return new_user

@app.get("/users", response_model=List[UserOut])
async def get_users():
    return mock_db

if __name__ == "__main__":
    # In production, we'll run via Docker. This is for local testing.
    uvicorn.run(app, host="0.0.0.0", port=8001)
