import os
import httpx
from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from auth_middleware import verify_jwt_and_version, rate_limit_middleware

# 🚀 Init API Gateway (The Gateway Guardian)
app = FastAPI(title="Messenger API Gateway", version="1.0.0")

# 🌐 CORS: Only allow our trusted Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, set to your FE domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 🗺️ Internal Service Mappings (Using Docker Service Names preferably)
SERVICES = {
    "auth": os.getenv("AUTH_SERVICE_URL", "http://localhost:8001"),
    "user": os.getenv("USER_SERVICE_URL", "http://localhost:8002"),
    "chat": os.getenv("CHAT_SERVICE_URL", "http://localhost:8003"),
    "storage": os.getenv("STORAGE_SERVICE_URL", "http://localhost:8004"),
    "notification": os.getenv("NOTIFICATION_SERVICE_URL", "http://localhost:8005"),
    "search": os.getenv("SEARCH_SERVICE_URL", "http://search-service:8000"),
}

# 🛠️ Async HTTP Client (Pooled for high performance)
client = httpx.AsyncClient(timeout=10.0)

@app.on_event("shutdown")
async def shutdown():
    await client.close()

# 🛡️ GLOBAL HANDLER: Dynamic Proxy with Security check
@app.api_route("/{service_name}/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def gateway_proxy(
    request: Request, 
    service_name: str, 
    path: str,
    _rate_limit = Depends(rate_limit_middleware)
):
    """
    ULTIMATE PROXY:
    1. Check if service is valid.
    2. Check auth if not a public route.
    3. Forward to backend service.
    """
    # 🕵️ Step 1: Destination Check
    if service_name not in SERVICES:
        raise HTTPException(status_code=404, detail=f"Service '{service_name}' not found.")

    # 🛡️ Step 2: Security Check (Auth Guard)
    # Public endpoints: auth/login, auth/register, auth/health
    is_public = (service_name == "auth" and path in ["login", "register", "health"]) or (path == "health")
    
    user_payload = None
    if not is_public:
        # 🔐 Verify JWT & Revocation (Redis check)
        user_payload = await verify_jwt_and_version(request)
        if not user_payload:
            raise HTTPException(status_code=401, detail="Authentication required.")

    # 🚀 Step 3: Forward Request (Proxy)
    target_url = f"{SERVICES[service_name]}/{service_name}/{path}"
    
    # Copy headers (Forwarding JWT and User ID for microservices)
    headers = dict(request.headers)
    if user_payload:
        headers["X-User-ID"] = user_payload.get("sub")
        headers["X-User-Name"] = user_payload.get("username")

    try:
        # Transparent proxying of the body and method
        content = await request.body()
        response = await client.request(
            method=request.method,
            url=target_url,
            headers=headers,
            params=request.query_params,
            content=content
        )
        
        # 📦 Return the sub-service response
        return JSONResponse(
            status_code=response.status_code,
            content=response.json() if "application/json" in response.headers.get("content-type", "") else response.text
        )

    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail=f"Error connecting to '{service_name}' service: {exc}")

# 🏥 Gateway Health Check
@app.get("/health")
async def health():
    return {"status": "Gateway is online (Guardian Mode)", "services": list(SERVICES.keys())}
