# 👔 Phân Tích Usecase & Luồng Tương Tác Hệ Thống (Senior Deep Dive)

Chào bạn! Để xây dựng một hệ thống Messenger đẳng cấp Big Tech, chúng ta không chỉ code các tính năng rời rạc. Chúng ta phải thiết kế các **Luồng tương tác (Interactions)** sao cho chúng mượt mà, bảo mật và không bao giờ mất dữ liệu.

Dưới đây là 7 Usecase "xương sống" của hệ thống với luồng tương tác chi tiết giữa các Microservices.

---

## 🔐 Usecase 1: Đăng Nhập & Cấp Phát Danh Tính (Auth Flow)
*   **Mục tiêu:** Xác thực người dùng và cấp "thẻ bài" JWT.
*   **Luồng tương tác:**
    1.  **Frontend** gửi `username/password` tới **API Gateway**.
    2.  **API Gateway** chuyển tiếp tới **Auth Service**.
    3.  **Auth Service** kiểm tra DB, băm mật khẩu Argon2. Nếu đúng, nó tạo bộ đôi Access Token & Refresh Token.
    4.  **Auth Service** lưu `token_version` của User vào **Redis** (để quản lý Logout sau này).
    5.  **Auth Service** trả về Token cho Frontend.
*   **Điểm Senior:** Token được gắn `version` để phục vụ cơ chế thu hồi ngay lập tức.

---

## 🚪 Usecase 2: Đăng Xuất Toàn Bộ Thiết Bị (Logout Everywhere)
*   **Mục tiêu:** Vô hiệu hóa mọi phiên làm việc khi nghi ngờ rò rỉ tài khoản.
*   **Luồng tương tác:**
    1.  **User** nhấn "Logout All" -> **Auth Service**.
    2.  **Auth Service** tăng `token_version` trong Database và cập nhật ngay vào **Redis**.
    3.  **Hành động tức thì:** Bất kỳ request nào từ các thiết bị khác gửi tới **API Gateway** kèm Token cũ (mang `version` cũ) sẽ bị Gateway check Redis và **Chặn đứng (401)** ngay tại cửa.
*   **Điểm Senior:** Dùng Redis để việc check version diễn ra trong < 0.1ms, không làm nghẽn hệ thống.

---

## 💬 Usecase 3: Nhắn Tin Thời Gian Thực (The Real-time Chat)
*   **Mục tiêu:** Tin nhắn đi từ A đến B trong < 100ms.
*   **Luồng tương tác:**
    1.  **User A** gửi tin qua WebSocket tới **Chat Service (Node 1)**.
    2.  **Chat Service** gọi **gRPC** sang **User Service** để check: *"A có bị B block không?"*.
    3.  Nếu OK, **Chat Service** lưu tin nhắn vào DB + ghi vào bảng **Outbox**.
    4.  **Định tuyến:** Nếu User B đang kết nối ở **Chat Service (Node 2)**, Node 1 sẽ bắn tin nhắn lên **Redis Pub/Sub**. Node 2 nhận được và đẩy ngay xuống máy User B.
    5.  **Offline:** Nếu B offline, Chat Service bắn một Event vào **RabbitMQ** để **Notification Service** gửi Push Notification.
*   **Điểm Senior:** Kết hợp gRPC (Check quyền) + Redis Pub/Sub (Định tuyến) + RabbitMQ (Gửi bù khi offline).

---

## 🖼️ Usecase 4: Gửi Multimedia & View-once (Smart Storage)
*   **Mục tiêu:** File được xử lý ngầm và tự động xóa sau khi xem.
*   **Luồng tương tác:**
    1.  **User A** upload ảnh lên **Storage Service (MinIO)**.
    2.  **Storage Service** ghi Metadata (loại file, dung lượng) vào DB.
    3.  **Xử lý ngầm:** Storage bắn tin vào **RabbitMQ**. Các **Worker** nhặt tin để tạo ảnh thu nhỏ (Thumbnail).
    4.  **View-once Logic:** Khi User B nhấn "Xem", Chat Service báo cho **Saga Orchestrator**. 
    5.  **Saga** sẽ ra lệnh xóa Metadata trong DB và ném lệnh vào RabbitMQ để Worker xóa file thật trên MinIO sau 10 giây.
*   **Điểm Senior:** Dùng Saga Pattern để đảm bảo "Đã xem thì chắc chắn phải xóa cả ở DB lẫn trên đĩa cứng".

---

## ☁️ Usecase 5: Lưu Trữ Đám Mây Thông Minh (Zalo Cloud Style)
*   **Mục tiêu:** Tự động phân loại dữ liệu người dùng gửi vào Cloud.
*   **Luồng tương tác:**
    1.  **User** gửi file vào khung "Cloud của tôi".
    2.  **Storage Service** nhận file, bóc tách `MIME type` (ví dụ: `pdf`, `mp4`, `jpg`).
    3.  **Gắn nhãn:** Service lưu thông tin vào PostgreSQL kèm thẻ **Metadata** (Categorization: "Documents", "Media", "Links").
    4.  **Truy xuất:** Khi User mở tab Cloud, Frontend gọi API với filter `tag=Media`. Storage Service chỉ việc `SELECT` theo index Metadata trong DB.
*   **Điểm Senior:** Phân loại bằng Metadata Labeling thay vì dùng Cây thư mục (Tree) truyền thống để tăng tốc độ truy vấn.

---

## 🤝 Usecase 6: Kết Bạn & Phòng Chống Block (Social Interaction)
*   **Mục tiêu:** Đồng bộ hóa quyền hạn giữa các service.
*   **Luồng tương tác:**
    1.  **User A** nhấn Block B -> **User Service**.
    2.  **User Service** cập nhật DB và bắn một Event "RELOAD_CACHE_BLOCK" vào **RabbitMQ**.
    3.  **Chat Service** đang nghe RabbitMQ sẽ lập tức xóa **Redis Cache** liên quan đến cặp A-B.
    4.  **Kết quả:** Ngay giây tiếp theo B gửi tin cho A, Chat Service thấy Cache trống, gọi gRPC sang User Service và biết B đã bị Block -> Chặn ngay lập tức.
*   **Điểm Senior:** Dùng Event-driven để xóa Cache (Cache Invalidation), đảm bảo tính thời gian thực cho sự bảo mật.

---

## 🕵️ Usecase 7: Truy Vết Lỗi Hệ Thống (Observability Flow)
*   **Mục tiêu:** Biết tại sao tin nhắn bị chậm.
*   **Luồng tương tác:**
    1.  Một Request đi vào **API Gateway**, Gateway sinh ra một mã **Trace ID** duy nhất.
    2.  Trace ID này được đính kèm vào mọi yêu cầu tiếp theo (gRPC header, RabbitMQ message).
    3.  Mọi service khi làm việc đều ghi log kèm Trace ID này gửi về **Kibana/Jaeger**.
    4.  Kỹ sư chỉ cần search Trace ID để thấy biểu đồ thời gian: Gateway (1ms) -> Chat (5ms) -> gRPC User (3ms) -> RabbitMQ (2s - Kẹt ở đây!).
*   **Điểm Senior:** Sử dụng Distributed Tracing để "nhìn thấu" toàn bộ hệ thống phân tán.

---

### 👑 Lời kết từ Senior Architect:

Mọi Usecase đều được thiết kế để **"Tự phục hồi"**. Nếu RabbitMQ sập, ta có Outbox bù đắp. Nếu User Service chậm, ta có Redis Caching bảo vệ. Nếu một Service sập, ta có Circuit Breaker ngắt cầu chì.

**Đây chính là sự khác biệt giữa một hệ động mớ code rời rạc và một hệ thống chuẩn Big Tech.** 🚀🏗️💻
