# 🎯 Lộ Trình Triển Khai Thực Chiến (Ultimate Roadmap )

Chào bạn! Dựa trên toàn bộ hồ sơ thiết kế mà chúng ta đã chốt, đây là bản kế hoạch chi tiết nhất. Mỗi giai đoạn được thiết kế để bạn có thể **thấy ngay kết quả hiển thị trên màn hình** và **tương tác được** với hệ thống.

---

## 🏗️ Phase 1: Nền Móng & Cấu Trúc (Infrastructure & Scaffolding)
*   **Backend:**
    - Thiết lập `docker-compose.yml` với PostgreSQL (5 DBs), Redis, RabbitMQ, và MinIO.
    - Cấu hình Shared Proto (gRPC) cho toàn bộ hệ thống.
    - Setup khung FastAPI cho các service đầu tiên (Auth & User).
*   **Frontend:**
    - Khởi tạo Next.js, Tailwind CSS và kiến trúc Atomic Design.
    - Xây dựng Layout cơ bản (Navbar, Sidebar) chưa có dữ liệu.
*   **🎯 Goal: "Hệ thống sống"** - Truy cập được Dashboard các hạ tầng và thấy trang Home của App.

## 🚪 Phase 2: Cửa Ngõ & Danh Tính (Auth, Gateway & Login)
*   **Backend:**
    - **Auth Service:** Đăng ký, Đăng nhập dùng **Argon2**. Cấp Access/Refresh Token.
    - **API Gateway:** Code Middleware verify JWT và **Rate Limiter** trên Redis.
    - **Redis:** Lưu phiên bản Token (`token_version`) cho từng User.
*   **Frontend:**
    - Trang Login/Register hoàn thiện với Validation (Zod).
    - Quản lý trạng thái Global (Zustand) để lưu thông tin User.
    - Triển khai **Protected Routes** (Chưa login không vào được Dashboard).
*   **🎯 Goal: "Đăng nhập thực tế"** - Có thể tạo tài khoản, đăng nhập vào cửa ngõ Gateway và thấy thông tin cá nhân.

## 🤝 Phase 3: Kết Nối Xã Hội (User Service & Social UI)
*   **Backend:**
    - **User Service:** API tìm kiếm người dùng, gửi/nhận lời mời kết bạn.
    - **gRPC Server:** Mở cổng để sau này Chat Service có thể hỏi quyền bạn bè.
    - **Redis:** Cache trạng thái bạn bè của User để truy xuất nhanh.
*   **Frontend:**
    - Trang Tìm kiếm User & Danh sách gợi ý.
    - Giao diện quản lý Lời mời kết bạn (Accept/Decline).
    - Trang Profile cá nhân của người khác.
*   **🎯 Goal: "Kết nối bạn bè"** - User có thể tìm thấy nhau và trở thành "Bạn bè" trên hệ thống.

## ⚡ Phase 4: Trái Tim Messenger (Real-time Chat & WebSocket)
*   **Backend:**
    - **Chat Service:** Xử lý kết nối WebSocket bền vững.
    - **Presence:** Lưu trạng thái Online/Offline và "Last Seen" vào Redis.
    - **Redis Pub/Sub:** Điều tuyến tin nhắn giữa các máy chủ Chat (Sticky Sessions).
*   **Frontend:**
    - Giao diện khung Chat 1-1 thời gian thực.
    - Hiển thị Chấm xanh online và trạng thái "Đang nhập tin nhắn..." (Typing).
*   **🎯 Goal: "Nhắn tin tức thì"** - Hai bạn của nhau có thể chat chữ tốc độ cao và thấy nhau online.

## 📸 Phase 5: Đa Phương Tiện & Độ Tin Cậy (Storage & Event-Driven)
*   **Backend:**
    - **Storage Service:** Upload trực tiếp lên MinIO và gán Metadata ban đầu.
    - **RabbitMQ Workers:** Tự động nén ảnh, tạo Thumbnail sau khi upload.
    - **Outbox Pattern:** Đảm bảo tin nhắn đã vào DB thì chắc chắn Notification sẽ nổ chuông.
*   **Frontend:**
    - Gửi Ảnh/File đính kèm từ khung chat.
    - Hệ thống Reaction (thả tim, haha) và Trả lời tin nhắn (Reply).
    - Hiển thị Toast thông báo khi có tin nhắn mới (Push Notification giả lập).
*   **🎯 Goal: "Giao tiếp sinh động"** - Có thể gửi ảnh, video, tương tác cảm xúc và không lo mất tin nhắn.

## ☁️ Phase 6: Thông Minh & Chịu Lỗi (Smart Cloud & Resilience)
*   **Backend:**
    - **Smart Cloud:** Logic tự động lọc Media, File, Link từ toàn bộ lịch sử chat.
    - **Saga Pattern:** Luồng xóa tài khoản/hủy kết bạn sạch sẽ ở mọi service.
    - **Circuit Breaker:** Ngắt kết nối khi Notification hoặc Search service bị nghẽn.
*   **Frontend:**
    - Tab **"Cloud của tôi"** (Zalo Style) với các Filter chuyên sâu.
    - Chế độ **View-once** (Xem 1 lần) - Ảnh tự biến mất sau khi xem.
*   **🎯 Goal: "Hệ thống chuẩn Big Tech"** - Hệ thống thông minh, tự động hóa và cực kỳ bền bỉ (Resilient).

---

### 🧙‍♂️ File "Kim Chỉ Nam" tôi sẽ bám sát:
1.  **[business_requirements.md](file:///Users/minhunix/Study/Learn_Microservice/docs/business_requirements.md)** (Chốt tính năng).
2.  **[usecase_interactions_analysis.md](file:///Users/minhunix/Study/Learn_Microservice/docs/usecase_interactions_analysis.md)** (Chốt luồng đi).
3.  **[final_architecture_diagram.md](file:///Users/minhunix/Study/Learn_Microservice/docs/final_architecture_diagram.md)** (Chốt sơ đồ v4.0).

**Nếu bạn đã hài lòng với lộ trình chi tiết này, hãy cho tôi lệnh "CODE" để chúng ta thực hiện Phase 1 ngay lập tức!** 🚀🏗️💻
