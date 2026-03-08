# 🖼️ Sơ Đồ Kiến Trúc Hệ Thống Chi Tiết (v3.0) - Google Architecture Style

Chào bạn! Đây là bản vẽ kiến trúc "đỉnh cao" nhất, được thiết kế theo phong cách chuyên nghiệp của Big Tech (Google/AWS). Sơ đồ này không chỉ cho thấy các Service mà còn tập trung vào **Sự tương tác (Interactions)** và **Luồng dữ liệu (Data Flows)** giữa chúng.

![Ultimate System Architecture](/Users/minhunix/Study/Learn_Microservice/docs/system_architecture_detailed.png)

---

## 📘 Giải thích các "Mạch máu" của hệ thống (Service Interactions)

### 1. 🛡️ Gateway Layer & Security
- **Load Balancer:** Phân phối tải cho cụm **API Gateway Cluster**.
- **Token Scrutiny:** Gateway tự verify JWT nội bộ (Local Verify) để đảm bảo tốc độ tối đa trước khi điều hướng (Routing) vào bên trong.

### 2. 📞 Giao tiếp gRPC (Internal Communication)
- **Chat <-> User (Verify Friendship):** Khi có tin nhắn, Chat Service gọi gRPC sang User Service để check quyền bạn bè/chặn trong tích tắc.
- **Auth <-> Database:** Auth Service quản lý **Refresh Token** và **Token Version** để phục vụ tính năng Logout Everywhere.

### 3. ⚡ Redis Pub/Sub (跨服务器通信 - Cross-server Communication)
- Vì người dùng có thể kết nối WebSocket vào các máy chủ Chat khác nhau (Sticky Sessions), **Redis Pub/Sub** đóng vai trò là "cầu nối" để đẩy tin nhắn đúng địa chỉ người nhận dù họ đang ở bất kỳ đâu.

### 4. 🚀 RabbitMQ & Outbox (Event Driven)
- **Outbox Pattern:** Mỗi service đều có cơ chế Outbox để đảm bảo tin nhắn/dữ liệu đã lưu vào DB thì **chắc chắn** sự kiện sẽ được bắn vào RabbitMQ.
- **Async Tasks:** Notification Service nhặt event từ RabbitMQ để gửi Push; Search Service nhặt để đánh chỉ mục (Index).

### 5. ☁️ Smart Storage (Zalo Cloud Style)
- **Auto-Categorization:** Storage Service tích hợp công cụ phân loại tự động. Ngay khi file được đẩy lên MinIO, hệ thống sẽ gán nhãn Metadata (Ảnh, Video, Docs, Links) để User lọc nhanh trong "Cloud của tôi".

---

### 🧙‍♂️ Ghi chú dành cho Senior Developer:

Bản vẽ này là "Kim chỉ nam" để chúng ta code. Nó thể hiện rõ:
- **Tính sẵn sàng cao (High Availability):** Qua cụm Load Balancer và Gateway Cluster.
- **Tính nhất quán dữ liệu (Data Consistency):** Qua Outbox Pattern và gRPC.
- **Trải nghiệm mượt mà:** Qua Redis Pub/Sub và Smart Categorization.
- Có khả năng **Tự phục hồi (Resilient)**.
- Có khả năng **Scale ngang (Scalable)** không giới hạn.
- Có khả năng **Bảo mật tuyệt đối** ngăn chặn truy cập trực tiếp vào Service.

Tất cả đã sẵn sàng trong thư mục `/docs` để chúng ta bắt đầu thực thi! 🚀🏗️💻
