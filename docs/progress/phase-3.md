# Phase 3 Progress Report

## phase scope
- User Service social domain completion: user search, friend-request lifecycle, suggestions, and block-aware rules.
- Internal gRPC friendship check hardening with Redis cache alignment.
- Frontend social UI completion: pending requests, suggestion list, friend list, and direct chat selection.

## issues detected
- User profile data was not reliably synchronized from Auth to User service, causing empty/inconsistent social data.
- Friendship request flow allowed attempts even when one side had blocked the other.
- Social UI lacked documented suggestion list and did not expose a clear friend list for chat entry.
- User-service Redis cache config in compose was incomplete (`REDIS_HOST/PORT` not injected).
- gRPC friendship cache was directional and could miss opposite-direction lookups.

## fixes implemented
- Added profile sync event publisher in Auth service:
  - [auth.py](/Users/minhunix/Study/Learn_Microservice/services/auth_service/src/api/auth.py)
  - Emits `user.profile.sync` on register/login via RabbitMQ.
- Added User service profile sync worker:
  - [profile_sync_worker.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/src/services/profile_sync_worker.py)
  - Upserts profile records idempotently from event stream.
- Extended User API social endpoints and rules:
  - [user.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/src/api/user.py)
  - Search now covers `username` + `display_name` and excludes requester.
  - Added `GET /user/suggestions`.
  - Added block/profile existence checks before friend request creation.
  - Added/kept pending-request listing and accept/decline flows.
- Hardened gRPC friendship cache symmetry:
  - [grpc_server.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/src/services/grpc_server.py)
  - Cache writes now populate both `(A,B)` and `(B,A)` keys.
- Updated User service runtime wiring:
  - [main.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/main.py)
  - Starts gRPC server, saga worker, and profile sync worker.
- Aligned compose env for user-service Redis usage:
  - [docker-compose.yml](/Users/minhunix/Study/Learn_Microservice/docker-compose.yml)
- Completed social UI in conversation sidebar:
  - [ConversationList.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/components/ConversationList.tsx)
  - Shows pending requests, suggestions, and friend list.
  - Supports accept/decline, send-request, open-chat, and profile actions.

## refactors applied
- Standardized User service to modular `src/*` architecture entrypoint with background workers.
- Added event-driven profile ownership sync instead of synchronous cross-service coupling.
- Consolidated social sidebar data loading through a single async refresh path.

## assumptions
- `user.profile.sync` is treated as idempotent, last-write-wins for profile mirror fields.
- Suggestion ranking is currently simple (`username` order) and intentionally lightweight for phase scope.
- Existing broad repository refactor state outside this phase remains unchanged unless required for phase functionality.

## validations run
- `PYTHONPYCACHEPREFIX=/tmp/pycache python3 -m compileall -q services/user_service/src services/auth_service/src services/gateway_service/src` (pass)
- `npm exec -- tsc --noEmit -p tsconfig.json` in `frontend` (pass)
- `docker compose up -d --build` (pass)
- `docker compose ps` and `docker compose logs --tail ...` for `user/auth/gateway/chat/notification` (all healthy)
- Direct host-port smoke test via `curl http://localhost:8080` was not executable in sandbox (connection blocked), so runtime verification is container-health/log based.

## known limitations
- End-to-end API assertions from host shell are limited by sandbox network constraints.
- Suggestion algorithm is not relevance-ranked yet (no activity/graph scoring in this phase).

## git commit hash/message
- hash: `pending`
- message: `fix(phase-3): user service and social feature gaps`
