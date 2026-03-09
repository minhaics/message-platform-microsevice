# Phase 6 - Smart Cloud & Resilience

## Phase scope
- Smart Cloud backend filtering theo `media/files/links/music`.
- View-once media có luồng mở 1 lần và tự dọn dẹp.
- Saga cleanup/account deletion chạy ổn định, tránh lỗi SQL injection/raw string.
- Search indexing theo event để truy vấn cloud/history.

## Issues detected
- `storage_service` chưa có API cloud filter và chưa có `download` endpoint.
- `storage_service` + `chat_service` saga worker dùng raw SQL f-string, chưa có retry loop.
- `search_service` endpoint `/search/media` chỉ là placeholder, chưa ingest event.
- View-once chỉ ở mức UI, chưa có backend flow xóa metadata/object sau khi xem.
- Frontend upload trong khung chat không gọi `storage/confirm`, dẫn tới thiếu metadata.

## Fixes implemented
- `storage_service`
  - Thêm `GET /storage/cloud` (filter `category`, `format`, `q`, pagination).
  - Thêm `GET /storage/download?path=...` redirect presigned URL.
  - Nâng `POST /storage/confirm` với phân loại metadata tự động (`category`, `extension`, `is_view_once`).
  - Bổ sung schema cột mới: `category`, `file_extension`, `is_view_once`, `deleted_at`.
  - Saga worker nghe 2 event:
    - `saga.account.deletion.started`
    - `saga.media.view_once.opened`
  - View-once cleanup: xóa object MinIO + đánh dấu `deleted_at`.

- `chat_service`
  - Bổ sung cột `messages.is_view_once`, `messages.viewed_at`.
  - WebSocket `send_message` nhận cờ `view_once`.
  - Thêm emit event `search.index.message`.
  - Thêm API `POST /chat/view-once/{message_id}/open`:
    - validate quyền
    - đánh dấu đã xem
    - publish `saga.media.view_once.opened`.
  - Chuẩn hóa `get_history` trả payload đã serialize; view-once đã xem trả `VIEW_ONCE_EXPIRED`.
  - Saga cleanup chuyển sang parameterized SQL + reconnect loop.

- `search_service`
  - Thêm worker `index_worker` ingest `search.index.message`.
  - Thêm xử lý cleanup index khi `saga.account.deletion.started`.
  - Mở rộng model index (`receiver_id`, `message_type`, `has_link`, `is_view_once`, `file_extension`, `storage_path`).
  - Hoàn thiện `GET /search/cloud` thay cho placeholder.

- `user_service`
  - Saga cleanup worker thêm reconnect loop, giữ parameterized SQL.

- `frontend`
  - `ChatWindow` upload file có bước `storage/confirm`.
  - Thêm toggle gửi media `View once`.
  - Thêm nút mở media 1 lần gọi `POST /chat/view-once/{message_id}/open`.
  - Dùng endpoint `storage/download` qua gateway thay hardcode URL cũ.

## Refactors applied
- Loại bỏ logic SQL f-string ở saga workers đã sửa.
- Tách helper parse/validate ở các API chính.
- Đồng bộ hóa event-driven giữa chat -> search -> storage cleanup.

## Assumptions
- View-once áp dụng cho payload `FILE:<name>|<path>`.
- Sau khi mở view-once, nội dung hiển thị dạng expired marker thay vì trả link cũ.
- Cloud filter backend hiện tập trung metadata + message index; frontend sidebar hiện vẫn ưu tiên render local context của hội thoại.

## Validations run
- `PYTHONPYCACHEPREFIX=/tmp/pycache python3 -m compileall ...` cho `storage/chat/search/user` services: pass.
- `docker compose up -d --build` cho các service chính: pass, containers `Up`.
- Health check nội bộ trong gateway container:
  - `/health`, `/search/health`, `/storage/health`, `/chat/health`, `/user/health` đều `200`.
- Smoke test qua gateway:
  - đăng ký/login theo phone number: pass.
  - `/storage/cloud`, `/search/cloud`, `/user/suggestions`: pass.

## Known limitations
- Frontend lint toàn repo còn lỗi/warning cũ ngoài phạm vi Phase 6.
- `frontend` dev log có lỗi thiếu `zustand` trước khi sync lại `node_modules` trong container; đã chạy `npm install` để ổn định runtime.
- `user_service` log có stack trace task cleanup từ vòng restart trước; sau startup worker vẫn hoạt động bình thường.

## Git commit hash/message
- Pending after commit
