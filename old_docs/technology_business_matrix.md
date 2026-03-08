# 🧩 Ma Trận Công Nghệ & Nghiệp Vụ (Technology-Business Matrix)

Tài liệu này trình bày chi tiết cách chúng ta áp dụng các công nghệ tiêu chuẩn Big Tech vào từng nghiệp vụ cụ thể của hệ thống Messenger.

---

## 1. ⚡ FastAPI (Ứng dụng chính - Backend)
*   **Vai trò:** Core logic, xử lý các yêu cầu HTTP và WebSocket.
*   **Usecase áp dụng:**
    - **WebSocket Chat:** Sử dụng tính năng `async/await` của FastAPI để duy trì hàng ngàn kết nối WebSocket đồng thời mà không nghẽn RAM.
- **API Gateway:** Viết một "Custom Gateway" để xử lý xác thực tập trung. Gateway sẽ **tự giải mã và kiểm tra (Local Verify)** Access Token (JWT) ngay tại chỗ. Nó chỉ gọi sang Auth Service khi cần làm các tác vụ đặc thù về **Session/Refresh Token** (ví dụ: cấp mới thẻ khi hết hạn).

## 2. 🧠 Redis (Cache & Real-time State)
*   **Vai trò:** Bộ nhớ tạm siêu tốc (RAM-based).
*   **Usecase áp dụng:**
    - **Presence (Chấm xanh):** Lưu trạng thái `online:user_id` của người dùng. Khi User ngắt WebSocket, key này tự động biến mất sau một thời gian ngắn (TTL).
    - **Permission Cache:** Lưu kết quả kiểm tra quan hệ bạn bè/block để Gateway không phải hỏi User Service liên tục.
    - **Pub/Sub:** Dùng để đẩy tin nhắn định tuyến giữa các máy chủ Chat khác nhau (Sticky Session workaround).

## 3. 📨 RabbitMQ (Message Broker - Async Tasks)
*   **Vai trò:** Trạm trung chuyển tin nhắn và xử lý ngầm.
*   **Usecase áp dụng:**
    - **Push Notifications:** Chat Service ném event `send_push` vào hàng đợi. Notification Service rảnh thì lấy ra gửi tới điện thoại.
    - **Media Processing:** Khi User gửi ảnh 10MB, RabbitMQ nhận lệnh nén ảnh (Thumbnail generation) để không làm treo luồng chat chính.
    - **Dead Letter Queue (DLQ):** Xử lý các tin nhắn lỗi mà không làm nghẽn hàng đợi chính.

## 4. 📞 gRPC (Internal Communication)
*   **Vai trò:** Giao tiếp nội bộ siêu nhanh bằng nhị phân.
*   **Usecase áp dụng:**
- **Friendship Check:** **Chat Service** gọi sang **User Service** để hỏi về quyền được nhắn tin của 2 người dùng (Luồng chính trong nghiệp vụ chat).
- **Identity Revocation:** **User Service** gọi sang **Auth Service** (Luồng phụ: Khi profile user bị xóa hoặc khóa, cần báo cho Auth để vô hiệu hóa tài khoản ngay lập tức).

## 5. 🔄 Saga Pattern (Distributed Transactions)
*   **Vai trò:** Đảm bảo tính đồng nhất dữ liệu trên nhiều service.
*   **Usecase áp dụng:**
    - **Account Deletion:** Khi xóa tài khoản, phải đảm bảo: (Auth xóa) -> (User xóa profile) -> (Chat xóa tin nhắn). Nếu bước cuối cùng lỗi, Saga sẽ kích hoạt "Hàm bù đắp" để khôi phục lại dữ liệu ở các bước trước hoặc đánh dấu xóa sau.

## 6. 📦 MinIO / S3 (Storage)
*   **Vai trò:** Object Storage lưu trữ file lớn.
*   **Usecase áp dụng:**
    - **Multimedia Chat:** Lưu trữ vĩnh viễn Ảnh/Video/File đính kèm.
    - **Personal Cloud:** Hệ thống quản lý file cá nhân (Tải lên, Preview, Sắp xếp thư mục).

## 7. 📤 Outbox Pattern (Reliable Messaging)
*   **Vai trò:** Đảm bảo luồng Save DB -> Send Event luôn thành công.
*   **Usecase áp dụng:**
    - **Guaranteed Chat Notification:** Lưu tin nhắn vào DB và lưu 1 bản ghi vào bảng `Outbox`. Nếu Broker chết, hệ thống vẫn còn lưu vết ở DB để gửi lại tin nhắn sau đó, đảm bảo đối phương luôn nhận được thông báo.

## 8. 🛡️ Circuit Breaker (Fault Tolerance)
*   **Vai trò:** Ngắt cầu chì khi service hỏng.
*   **Usecase áp dụng:**
    - **Notification Failure:** Nếu hệ thống gửi Push (Firebase) bị chậm, Chat Service sẽ ngắt kết nối tạm thời tới Notification Service để tránh tình trạng "Chat bị quay vòng vòng" vì đợi server thông báo.

---
> [!NOTE]
> Tất cả các công nghệ trên sẽ được tích hợp một cách nhịp nhàng trong dự án Messenger để tạo nên một hệ thống chịu tải và bảo mật tốt nhất.
