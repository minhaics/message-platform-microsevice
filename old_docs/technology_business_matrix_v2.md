# 🧩 Ma Trận Công Nghệ & Nghiệp Vụ Chuyên Sâu (Tech-Business Matrix v2.0)

Chào bạn! Với tư cách là **Senior Architects từ Big Tech**, tôi đã xây dựng bản ma trận này để đảm bảo không có một "khe hở" nào trong tư duy thiết kế. Đây là bản ánh xạ chi tiết nhất, không cắt bớt bất kỳ logic nào từ bản đặc tả nghiệp vụ.

---

## 1. 🔐 Authentication & Session Management (Auth Service)
*   **Công nghệ:** JWT (JSON Web Token), Argon2, Redis.
*   **Usecase Chi Tiết:**
    - **Đăng ký/Đăng nhập:** Mã hóa mật khẩu bằng **Argon2** (chuẩn mới nhất thay cho Bcrypt). Cấp phát JWT Access Token và Refresh Token.
    - **Logout Everywhere:** Sử dụng **Token Versioning** lưu trong Database & Cache (Redis). Khi User chọn xóa mọi phiên, version trong Redis tăng lên -> Toàn bộ Token cũ bị Gateway chặn đứng ngay lập tức.
    - **Verify Token:** Gateway tự verify chữ ký JWT (Stateless) nhưng check `token_version` trong Redis (Stateful) để đảm bảo thẻ chưa bị thu hồi.

## 2. 💬 Real-time Messaging & Connections (Chat Service)
*   **Công nghệ:** WebSockets (FastAPI), Redis Pub/Sub, Redis Sorted Sets.
*   **Usecase Chi Tiết:**
    - **Duy trì kết nối:** FastAPI duy trì hàng ngàn kết nối WebSocket bền vững.
    - **Định tuyến tin nhắn (Sticky Session):** Dùng **Redis Pub/Sub**. Nếu User A kết nối Server 1, User B kết nối Server 2. Khi B gửi tin cho A, Server 2 sẽ đẩy tin nhắn lên kênh `user_a_channel` trên Redis. Server 1 "nghe" thấy và đẩy xuống máy User A qua WebSocket.
    - **Trạng thái tin nhắn (Delivered/Seen):** Khi người nhận mở app, một event qua WebSocket bắn lên Server -> Server dùng **Sorted Sets** trong Database để cập nhật hàng loạt trạng thái "Seen" cho tất cả tin nhắn cũ.

## 3. 👥 Social Relationships & Privacy (User Service)
*   **Công nghệ:** gRPC, Redis Caching.
*   **Usecase Chi Tiết:**
    - **Kiểm tra bạn bè (gRPC):** Khi User A gửi tin cho B, Chat Service gọi **gRPC** sang User Service để hỏi: *"Hợp lệ không?"*.
    - **Phòng chống Block (Real-time check):** Chat Service kiểm tra **Redis Cache** trước khi gửi tin. Nếu User B vừa Block User A, một Event từ RabbitMQ sẽ xóa ngay Cache bạn bè tại Chat Service, buộc nó phải hỏi lại và chặn tin nhắn của A ngay tức khắc.

## 4. 📂 Multimedia & Intelligent Cloud (Storage Service)
*   **Công nghệ:** MinIO (S3 Compatible), RabbitMQ, Async Workers.
*   **Usecase Chi Tiết:**
    - **Upload Ảnh/Video:** Frontend upload trực tiếp lên **MinIO**. Storage Service ghi nhận Metadata vào PostgreSQL.
    - **View-once (Dùng 1 lần):** Khi tin nhắn Media này được đánh dấu "Seen", **Saga Pattern** kích hoạt: 
        1. Xóa record trong DB.
        2. Gửi lệnh vào RabbitMQ để Worker xóa file thật trên MinIO.
    - **Phân loại thông minh (Cloud cá nhân):** Sử dụng các thẻ **Metadata** gắn vào nội dung (Ảnh, Video, Docs, Links) để tự động phân loại và gom nhóm dữ liệu một cách thông minh, giúp User tìm lại cực nhanh mà không cần cây thư mục phức tạp.

## 5. 📨 Reliability & Notifications (Broker & Outbox)
*   **Công nghệ:** RabbitMQ, Outbox Pattern.
*   **Usecase Chi Tiết:**
    - **Outbox Pattern:** Khi bạn nhấn "Gửi", Chat Service thực hiện 2 việc trong 1 Transaction DB: 
        1. Lưu tin nhắn vào bảng `messages`.
        2. Lưu một sự kiện vào bảng `outbox`. 
    - **Đảm bảo không mất tin:** Một worker đọc bảng `outbox` và đẩy vào **RabbitMQ**. Kể cả khi RabbitMQ sập ngay lúc đó, tin nhắn vẫn còn ở DB để "gửi bù", đảm bảo đối phương luôn nhận được thông báo.
    - **Dead Letter Queue (DLQ):** Nếu thông báo cho đối phương thất bại quá 3 lần (do server Firebase lỗi), tin nhắn đó được đưa vào DLQ để kỹ sư kiểm tra, không làm nghẽn các tin nhắn khác.

## 6. 🛡️ Resilience & Fault Tolerance (Fault Management)
*   **Công nghệ:** Circuit Breaker, Exponential Backoff.
*   **Usecase Chi Tiết:**
    - **Ngắt cầu chì (Circuit Breaker):** Nếu **Notification Service** đang bị quá tải (phản hồi > 5s), Chat Service sẽ tự động ngắt kết nối. User vẫn Chat mượt mà, chỉ là hệ thống báo *"Thông báo có thể đến muộn"*.
    - **Tự động thử lại (Retry):** Khi gRPC gặp lỗi mạng tạm thời, hệ thống tự động thử lại sau 1s, 2s, 4s thay vì bóp chết server đích.

## 7. 🔍 Discovery & Scalability (Architecture Layer)
*   **Công nghệ:** Load Balancer (Nginx), Service Discovery.
*   **Usecase Chi Tiết:**
    - **Cân bằng tải:** **Load Balancer** đứng trước Gateway để phân phối tải cho nhiều Instance Gateway khác nhau.
    - **Service Discovery:** Các Service tự đăng ký tên của mình (ví dụ `CHAT_SERVICE`, `USER_SERVICE`). Gateway gọi tới bằng tên, không bao giờ dùng IP cứng.

---

> [!IMPORTANT]
> Đây là bản thiết kế đã được "cưỡng bức" sự ổn định. Mỗi một dòng yêu cầu nghiệp vụ của bạn đều có ít nhất 2 tầng công nghệ bảo vệ.
