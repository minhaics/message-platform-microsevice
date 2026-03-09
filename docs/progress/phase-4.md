# Phase 4 Progress Report

## phase scope
- Realtime chat compliance improvements: presence state, typing signal, and websocket heartbeat.
- Notification flow hardening and UI integration for bell panel + realtime push.
- Requested extension: phone number as primary registration identifier and friend-search key.

## issues detected
- Auth flow still required `email`; phone-based registration was not supported.
- User social search did not include phone number.
- Notification bell panel in sidebar used static mock data; not connected to realtime events.
- Notification worker was not reconnect-safe and used ephemeral exclusive queue.
- Chat realtime flow lacked explicit presence/last-seen endpoint and typing signal.

## fixes implemented
- Auth service upgraded to phone-primary identity:
  - [user.py](/Users/minhunix/Study/Learn_Microservice/services/auth_service/src/schemas/user.py): `phone_number` for register, `identifier` for login.
  - [user.py](/Users/minhunix/Study/Learn_Microservice/services/auth_service/src/models/user.py): added `phone_number` column.
  - [auth.py](/Users/minhunix/Study/Learn_Microservice/services/auth_service/src/api/auth.py):
    - register validates uniqueness by `username/phone_number`
    - login supports `username` or `phone_number`
    - profile-sync event now includes `phone_number`
  - [main.py](/Users/minhunix/Study/Learn_Microservice/services/auth_service/main.py): startup safety DDL adds `phone_number` column/index for existing DBs.
- User service phone-aware profile/search:
  - [user.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/src/models/user.py): added profile `phone_number`.
  - [user.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/src/schemas/user.py): phone fields in output/sync request.
  - [user.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/src/api/user.py): search now matches `username/display_name/phone_number`; profile sync updates phone.
  - [profile_sync_worker.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/src/services/profile_sync_worker.py): mirrors phone from auth events.
  - [main.py](/Users/minhunix/Study/Learn_Microservice/services/user_service/main.py): startup safety DDL for profile phone column/index.
- Chat service realtime enhancements:
  - [config.py](/Users/minhunix/Study/Learn_Microservice/services/chat_service/src/core/config.py): `PRESENCE_TTL_SECONDS`.
  - [chat.py](/Users/minhunix/Study/Learn_Microservice/services/chat_service/src/api/chat.py):
    - presence keys + last_seen maintenance in Redis
    - websocket actions: `presence_subscribe`, `typing`, `ping`
    - watcher-based presence broadcast
    - offline `notify.new_message` RabbitMQ event publish
  - [history.py](/Users/minhunix/Study/Learn_Microservice/services/chat_service/src/api/history.py): `GET /chat/presence/{user_id}`.
- Notification service reliability and UI integration:
  - [worker.py](/Users/minhunix/Study/Learn_Microservice/services/notification_service/src/services/worker.py): reconnect loop + durable queue + QoS.
  - [notification.py](/Users/minhunix/Study/Learn_Microservice/services/notification_service/src/api/notification.py): safe socket cleanup on send failure.
  - [NotificationCenter.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/components/NotificationCenter.tsx): pushes websocket events into Zustand + toast stack.
  - [SideNav.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/components/SideNav.tsx): bell badge + realtime list + clear action from store.
  - [useStore.ts](/Users/minhunix/Study/Learn_Microservice/frontend/src/store/useStore.ts): richer notification payload and user phone field.
- Frontend auth/social updates for phone-first UX:
  - [register/page.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/app/register/page.tsx): phone-based registration form.
  - [login/page.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/app/login/page.tsx): username/phone identifier login.
  - [page.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/app/page.tsx): guest bootstrap uses generated phone number.
  - [ConversationList.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/components/ConversationList.tsx): shows phone in social entries.
  - [ChatWindow.tsx](/Users/minhunix/Study/Learn_Microservice/frontend/src/components/ChatWindow.tsx): displays realtime typing/online/last-seen.

## refactors applied
- Unified realtime notification state via Zustand to avoid static sidebar panel drift.
- Added compatibility-safe startup DDL to evolve legacy schemas without blocking service boot.
- Improved websocket lifecycle with heartbeat/presence hooks for better online accuracy.

## assumptions
- Existing `email` DB column remains for backward compatibility, but product-facing registration now uses `phone_number`.
- Phone validation follows E.164-like format (`+` optional, 9-15 digits total).
- Presence is connection-driven; `last_seen` is set when sockets close/expire.

## validations run
- `PYTHONPYCACHEPREFIX=/tmp/pycache python3 -m compileall -q services/auth_service/src services/user_service/src services/chat_service/src services/notification_service/src` (pass)
- `npm exec -- tsc --noEmit -p tsconfig.json` in `frontend` (pass)
- `docker compose up -d --build` + `docker compose ps` + targeted service logs (pass)
- Container-level smoke tests via `docker exec messenger-gateway python`:
  - register with `phone_number` (pass)
  - login with `identifier=phone_number` (pass)
  - `/user/search` by phone fragment (pass)

## known limitations
- Sidebar bell currently uses in-memory notification state (no persisted inbox/history table yet).
- Presence without active websocket heartbeat eventually expires to offline by TTL design.

## git commit hash/message
- hash: `pending`
- message: `feat(phase-4): realtime chat compliance with architecture`
