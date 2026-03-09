import httpx
from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from src.core.config import settings
from src.middleware.auth import verify_jwt_and_version, rate_limit_middleware
from src.utils.circuit_breaker import registry

app = FastAPI(title=settings.PROJECT_NAME, version=settings.PROJECT_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = httpx.AsyncClient(timeout=settings.HTTP_TIMEOUT_SECONDS)

@app.on_event("shutdown")
async def shutdown():
    await client.aclose()

async def forward_request(service_name: str, target_url: str, method: str, headers: dict, params: dict, content: bytes):
    """Actual forwarding logic to be wrapped by Circuit Breaker."""
    response = await client.request(
        method=method,
        url=target_url,
        headers=headers,
        params=params,
        content=content
    )
    # Circuit breaker counts 5xx errors as failures
    if response.status_code >= 500:
        raise httpx.HTTPStatusError(f"Server Error {response.status_code}", request=None, response=response)
    return response

@app.api_route(
    "/{service_name}/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
)
async def gateway_proxy(
    request: Request, 
    service_name: str, 
    path: str,
    _rate_limit = Depends(rate_limit_middleware)
):
    if service_name not in settings.SERVICES:
        raise HTTPException(status_code=404, detail=f"Service '{service_name}' not found.")

    normalized_path = path.strip("/")
    is_public = (
        (service_name == "auth" and normalized_path in {"login", "register", "refresh", "health"})
        or normalized_path == "health"
    )
    
    user_payload = None
    if not is_public:
        user_payload = await verify_jwt_and_version(request)
        if not user_payload:
            raise HTTPException(status_code=401, detail="Authentication required.")

    target_url = f"{settings.SERVICES[service_name]}/{service_name}/{normalized_path}"
    headers = {k: v for k, v in request.headers.items() if k.lower() not in ["host", "content-length"]}
    
    if user_payload:
        headers["X-User-ID"] = user_payload.get("sub")
        headers["X-User-Name"] = user_payload.get("username")

    # 🛡️ CIRCUIT BREAKER PROTECTION
    breaker = registry.get_breaker(service_name)
    try:
        content = await request.body()
        response = await breaker.call(
            forward_request,
            service_name,
            target_url,
            request.method,
            headers,
            request.query_params,
            content
        )
        
        response_headers = {
            k: v
            for k, v in response.headers.items()
            if k.lower() not in {"content-length", "transfer-encoding", "connection"}
        }
        return Response(
            content=response.content,
            status_code=response.status_code,
            headers=response_headers,
            media_type=response.headers.get("content-type"),
        )

    except HTTPException:
        raise
    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail=f"Service connection failure: {exc}")
    except Exception as exc:
        # If circuit is open or service is down
        error_msg = str(exc)
        status_code = 503 if "OPEN" in error_msg else 502
        raise HTTPException(status_code=status_code, detail=f"Resilience Trigger: {error_msg}")

@app.get("/health")
async def health():
    return {"status": "Gateway is online (Resilient Mode)", "version": settings.PROJECT_VERSION}
