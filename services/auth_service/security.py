import os
from datetime import datetime, timedelta
from jose import jwt, JWTError
from argon2 import PasswordHasher
from dotenv import load_dotenv

load_dotenv()

# 🛡️ Security Parameters (Environment Configurable)
SECRET_KEY = os.getenv("AUTH_SECRET_KEY", "7b8a9c2d1e4f3a2b1c0d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
REFRESH_TOKEN_EXPIRE_DAYS = 7

# 🔑 Password Hashing (Argon2: Stronger than PBKDF2/BCrypt)
ph = PasswordHasher()

def hash_password(password: str) -> str:
    return ph.hash(password)

def verify_password(hashed_password: str, plain_password: str) -> bool:
    try:
        return ph.verify(hashed_password, plain_password)
    except Exception:
        return False

# 🎫 JWT Generation (Identity Token)
def create_token(data: dict, expires_delta: timedelta = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def create_access_token(user_id: str, username: str, token_version: int) -> str:
    """Access token for short-term API calls."""
    data = {
        "sub": user_id,
        "username": username,
        "token_ver": token_version,
        "type": "access"
    }
    return create_token(data, timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))

def create_refresh_token(user_id: str, token_version: int) -> str:
    """Refresh token for long-term session maintenance."""
    data = {
        "sub": user_id, 
        "token_ver": token_version,
        "type": "refresh"
    }
    return create_token(data, timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS))

# 🔍 Decode Token (Verification for internal usage)
def decode_token(token: str):
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None
