# Phase 2 Progress Report

## phase scope
- Auth/Gateway architecture alignment for secure login flow.
- Token lifecycle hardening (access/refresh/logout-everywhere behavior).
- Frontend login/register/protected-route alignment with Zod + Zustand.

## issues detected
- Gateway accepted non-access JWT types and had permissive token-version cache behavior.
- Gateway public-route handling was incomplete for `auth/refresh`.
- Gateway forwarding response handling was fragile for non-JSON upstream responses.
- Auth login only matched `username` (not email-style identifier), and refresh/logout error handling was weak.
- Frontend auth flow relied on direct `localStorage` writes instead of global auth store.
- Login/Register forms lacked Zod validation.

## fixes implemented
- Hardened Auth API in [services/auth_service/src/api/auth.py](/Users/minhunix/Study/Learn_Microservice/services/auth_service/src/api/auth.py):
  - login supports `username` or `email` identifier
  - refresh now syncs token version cache and returns `expires_in`
  - logout validates header and UUID, returns explicit user-not-found errors
  - redis cache writes now fail-soft instead of crashing auth flow
- Added gateway runtime controls in [services/gateway_service/src/core/config.py](/Users/minhunix/Study/Learn_Microservice/services/gateway_service/src/core/config.py):
  - `REQUIRE_TOKEN_VERSION_CACHE`
  - `RATE_LIMIT_REQUESTS`, `RATE_LIMIT_WINDOW_SECONDS`
  - `HTTP_TIMEOUT_SECONDS`
- Hardened JWT + rate limiting in [services/gateway_service/src/middleware/auth.py](/Users/minhunix/Study/Learn_Microservice/services/gateway_service/src/middleware/auth.py):
  - enforce `type=access`
  - optional fail-closed token-version cache behavior
  - resilient client-IP extraction and atomic Redis increment limiting
- Improved gateway proxy behavior in [services/gateway_service/main.py](/Users/minhunix/Study/Learn_Microservice/services/gateway_service/main.py):
  - method coverage includes `PATCH/OPTIONS/HEAD`
  - treats `auth/refresh` as public
  - forwards raw upstream response safely (JSON/non-JSON)
  - explicit request-error mapping
- Frontend auth state/validation upgrades:
  - [frontend/src/store/useStore.ts](/Users/minhunix/Study/Learn_Microservice/frontend/src/store/useStore.ts): add `setAuthFromToken`, unify persisted auth state
  - [frontend/src/lib/api.ts](/Users/minhunix/Study/Learn_Microservice/frontend/src/lib/api.ts): consume Zustand token first, centralized 401 logout behavior
  - [frontend/src/app/login/page.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/app/login/page.tsx): Zod validation + Zustand auth write
  - [frontend/src/app/register/page.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/app/register/page.tsx): Zod validation
  - [frontend/src/app/dashboard/page.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/app/dashboard/page.tsx): protected-route check via auth store
  - [frontend/src/app/page.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/app/page.tsx): guest login writes to auth store
- Config alignment updates:
  - [.env.example](/Users/minhunix/Study/Learn_Microservice/.env.example)
  - [docker-compose.yml](/Users/minhunix/Study/Learn_Microservice/docker-compose.yml)

## refactors applied
- Shifted frontend auth to a single source of truth (Zustand) while preserving backward localStorage compatibility.
- Moved gateway response handling to transparent passthrough to reduce proxy edge-case failures.
- Introduced configurable gateway security/rate-limit behavior for runtime tuning.

## assumptions
- Existing repository has in-progress refactors across many files; this phase commit isolates Auth/Gateway/Login improvements only.
- Strict phase order is preserved; phase-3+ domain features are not closed in this report.

## validations run
- `docker compose config` (pass)
- `python3 -m compileall` on touched auth/gateway modules (pass)
- `npm exec -- tsc --noEmit -p tsconfig.json` in frontend (pass)
- `npm --prefix frontend run lint` (fails due pre-existing lint debt outside this phase scope)

## known limitations
- Full lint compliance is not achieved due broad existing frontend code quality debt.
- End-to-end containerized auth integration test was not run in this step.

## git commit hash/message
- hash: `e66ac68`
- message: `refactor(phase-2): auth gateway architecture alignment`
