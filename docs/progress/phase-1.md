# Phase 1 Progress Report

## phase scope
- Infrastructure and scaffolding alignment for a runnable baseline.
- Externalized configuration for compose + services.
- Core Auth/User service startup reliability fixes.

## issues detected
- `docker-compose.yml` had hardcoded secrets, partial dependency ordering, and deprecated `version` usage.
- Gateway startup dependency graph did not include all routed backend services.
- Frontend WebSocket endpoints were hardcoded, violating config externalization expectations.

## fixes implemented
- Reworked [docker-compose.yml](/Users/minhunix/Study/Learn_Microservice/docker-compose.yml):
  - removed deprecated `version`
  - moved sensitive/runtime values to env interpolation
  - added infra health checks (`postgres`, `redis`, `rabbitmq`)
  - tightened `depends_on` conditions to improve startup ordering
  - aligned service envs (`AUTH_SECRET_KEY`, `RABBITMQ_URL`, `MINIO_*`, public WS vars)
- Expanded env templates in [.env.example](/Users/minhunix/Study/Learn_Microservice/.env.example) and mirrored runtime keys in [.env](/Users/minhunix/Study/Learn_Microservice/.env).
- Removed hardcoded WS hosts in frontend:
  - [frontend/src/components/ChatWindow.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/components/ChatWindow.tsx)
  - [frontend/src/components/NotificationCenter.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/components/NotificationCenter.tsx)

## refactors applied
- Standardized config flow via environment variables across compose and app runtime.
- Introduced typed request/response contracts for User API endpoints.
- Added deterministic notification id handling on frontend WS to prevent stale-removal bug.

## assumptions
- Mandatory docs are treated as source of truth; implementation work is applied in `/Users/minhunix/Study/Learn_Microservice` because `/Users/minhunix/Study/Learn_Microservice_Codex` currently contains docs/screens only.
- Existing later-phase features remain intact; phase-1 remediation focuses on infrastructure/scaffolding reliability.

## validations run
- `docker compose config` (passes with updated file).
- `python3 -m compileall` on touched Python service files using writable pycache prefix.
- `npm --prefix frontend run lint` (fails due pre-existing TypeScript/ESLint violations outside phase-1 scope).

## known limitations
- Full requirements from phases 2-6 are not closed in this phase report.
- End-to-end container boot and integration tests were not executed in this step.

## git commit hash/message
- hash: `15f9cc8`
- message: `feat(phase-1): infrastructure corrections and scaffolding alignment`
