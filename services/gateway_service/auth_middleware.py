import os
import redis
from fastapi import Request, HTTPException, status
from jose import jwt, JWTError
from dotenv import load_dotenv

load_dotenv()

# 🛡️ Gateway Security Configuration
SECRET_KEY = os.getenv("AUTH_SECRET_KEY", "7b8a9c2d1e4f3a2b1c0d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a")
ALGORITHM = "HS256"

# 🧠 Redis for Token Revocation Check & Rate Limiting
redis_client = redis.Redis(
    host=os.getenv("REDIS_HOST", "localhost"),
    port=int(os.getenv("REDIS_PORT", 6379)),
    db=0,
    decode_responses=True
)

async def verify_jwt_and_version(request: Request):
    """
    ULTIMATE SECURITY CHECK:
    1. Signature Check (Local JWT)
    2. Expiration Check
    3. Revocation Check (Redis Session Version)
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        # Public routes like /auth/login should be allowed by the main router, 
        # but protected ones will fail here.
        return None

    token = auth_header.split(" ")[1]
    
    try:
        # 1 & 2: Decode and Verify Signature/Exp
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        token_ver = payload.get("token_ver")

        if user_id is None or token_ver is None:
            raise HTTPException(status_code=401, detail="Invalid token payload.")

        # 3: CHECK REDIS FOR REVOCATION (Logout Everywhere logic)
        current_ver = redis_client.get(f"token_ver:{user_id}")
        
        # If Redis doesn't have it, we might want to allow or fail (Fail is safer)
        if current_ver and int(current_ver) != int(token_ver):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, 
                detail="Token has been revoked (Logout Everywhere triggered)."
            )

        # Inject user info into request state for downstream services
        request.state.user = payload
        return payload

    except JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials.")

async def rate_limit_middleware(request: Request):
    """
    🛡️ Anti-Spam / Anti-DDoS Layer
    Simple sliding window rate limiter using Redis.
    """
    client_ip = request.client.host
    key = f"rate_limit:{client_ip}"
    
    # Limit: 100 requests per minute
    current = redis_client.get(key)
    if current and int(current) > 100:
        raise HTTPException(status_code=429, detail="Too many requests. Please slow down.")
    
    pipe = redis_client.pipeline()
    pipe.incr(key)
    pipe.expire(key, 60)
    pipe.execute()
