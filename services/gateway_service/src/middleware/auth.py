import redis
from fastapi import Request, HTTPException, status
from jose import jwt, JWTError
from src.core.config import settings

# 🧠 Redis for Token Revocation Check & Rate Limiting
redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=0,
    decode_responses=True
)

async def verify_jwt_and_version(request: Request):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None

    token = auth_header.split(" ")[1]
    
    try:
        payload = jwt.decode(token, settings.AUTH_SECRET_KEY, algorithms=[settings.ALGORITHM])
        token_type = payload.get("type")
        user_id = payload.get("sub")
        token_ver = payload.get("token_ver")

        if token_type != "access" or user_id is None or token_ver is None:
            raise HTTPException(status_code=401, detail="Invalid token payload.")

        current_ver = redis_client.get(f"token_ver:{user_id}")
        if current_ver is None and settings.REQUIRE_TOKEN_VERSION_CACHE:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session state unavailable. Please login again.",
            )

        if current_ver is not None and int(current_ver) != int(token_ver):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, 
                detail="Token has been revoked."
            )

        request.state.user = payload
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials.")
    except redis.RedisError:
        raise HTTPException(status_code=503, detail="Authentication cache unavailable.")


def _get_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"

async def rate_limit_middleware(request: Request):
    if request.url.path == "/health" or request.url.path.endswith("/health"):
        return

    client_ip = _get_client_ip(request)
    key = f"rate_limit:{client_ip}"

    try:
        current = redis_client.incr(key)
        if current == 1:
            redis_client.expire(key, settings.RATE_LIMIT_WINDOW_SECONDS)
        if current > settings.RATE_LIMIT_REQUESTS:
            raise HTTPException(status_code=429, detail="Rate limit exceeded.")
    except redis.RedisError:
        # Availability over strict limiting if cache is unavailable.
        return
