# 🗺️ Lộ Trình Triển Khai Thực Chiến (Implementation Roadmap v2.0)

Chào bạn! Đây là bản lộ trình được thiết kế theo tư duy **MVP (Minimum Viable Product)** của Big Tech. Chúng ta không làm xong hết Backend rồi mới làm Frontend. Chúng ta làm theo từng tính năng hoàn chỉnh (Feature-driven) để mỗi giai đoạn bạn đều thấy được sản phẩm chạy thực tế.

---

## 🏗️ Phase 1: Nền Móng Hạ Tầng (Infrastructure & Boilerplate)
*   **Backend:** Khởi tạo Docker Compose (PostgreSQL, Redis, RabbitMQ) + Cấu hình gRPC base.
*   **Frontend:** Khởi tạo Next.js App, cài đặt Tailwind CSS và cấu hình kiến trúc thư mục.
*   **Mục tiêu: "Hệ thống sống"** - Chạy được các container hạ tầng, Frontend hiện trang Welcome.

## 🚪 Phase 2: Cửa Ngõ & Danh Tính (Auth, Gateway & Login UI)
*   **Backend:** 
    - Code **Auth Service** (Register/Login/JWT).
    - Code **API Gateway** (Custom FastAPI) để điều hướng.
*   **Frontend:** 
    - Giao diện Đăng ký / Đăng nhập.
    - Lưu JWT vào HttpOnly Cookie/LocalStorage.
*   **Mục tiêu: "Đăng nhập được"** - User có thể tạo tài khoản và đăng nhập vào hệ thống qua Gateway.

## 🤝 Phase 3: Kết Nối Xã Hội (User Service & Friend UI)
*   **Backend:** 
    - Code **User Service** (Profile, Friend Request, Search).
    - Database cho quan hệ bạn bè.
*   **Frontend:** 
    - Trang Hồ sơ cá nhân.
    - Thanh tìm kiếm người dùng và nút Gửi lời mời kết bạn.
*   **Mục tiêu: "Tìm thấy nhau"** - User có thể tìm kiếm và gửi/nhận lời mời kết bạn thực tế.

## ⚡ Phase 4: Trái Tim Messenger (Real-time Chat & WebSocket Hub)
*   **Backend:** 
    - Code **Chat Service** (WebSocket connection).
    - **Presence:** Lưu trạng thái Online/Offline vào Redis.
*   **Frontend:** 
    - Giao diện khung Chat 1-1.
    - Kết nối Socket.io để nhận tin nhắn tức thì.
    - Hiển thị Chấm xanh (Online status).
*   **Mục tiêu: "Nhắn tin được"** - Hai người bạn có thể nhắn tin văn bản thời gian thực và thấy nhau online.

## 📸 Phase 5: Cảm Xúc & Đa Phương Tiện (Multimedia & Interactions)
*   **Backend:** 
    - Code **Storage Service** (Upload tới MinIO).
    - Logic Reactions (Thả tim) và Reply tin nhắn.
    - **RabbitMQ Integration:** Gửi Push Notification qua hàng đợi.
*   **Frontend:** 
    - Nút chọn Ảnh/Video để gửi.
    - Menu biểu cảm (Reactions) và nút trả lời tin nhắn cũ.
*   **Mục tiêu: "Giao tiếp sinh động"** - User có thể gửi ảnh, video và tương tác cảm xúc trên tin nhắn.

## ☁️ Phase 6: Đám Mây Thông Minh & Tối Ưu (Advanced Cloud & Resilience)
*   **Backend:** 
    - Logic Phân loại tệp thông minh (Smart Categorization) cho Personal Cloud.
    - Triển khai **Circuit Breaker** (phòng thủ khi Notification sập).
    - Triển khai **Saga Pattern** cho luồng xóa tài khoản/hủy bạn bè.
*   **Frontend:** 
    - Tab "Cloud của tôi": Hiển thị danh sách tệp theo loại (Media, Files, Links, Music).
    - Chế độ View-once (Xem 1 lần) cho Media.
*   **Mục tiêu: "Messenger hoàn thiện"** - Hệ thống chạy ổn định, bền bỉ và đầy đủ tính năng thông minh như bản đặc tả.

---

### 🧙‍♂️ File "Kim Chỉ Nam" để bắt đầu Code:
Tôi sẽ bám sát tuyệt đối vào:
1.  [business_requirements.md](file:///Users/minhunix/Study/Learn_Microservice/business_requirements.md) (Nghiệp vụ - Chốt tính năng).
2.  [technology_business_matrix_v2.md](file:///Users/minhunix/Study/Learn_Microservice/technology_business_matrix_v2.md) (Công nghệ - Chốt công cụ).
3.  [final_architecture_diagram_v2.md](file:///Users/minhunix/Study/Learn_Microservice/final_architecture_diagram_v2.md) (Sơ đồ - Chốt luồng đi).

**Bạn đã sẵn sàng bước vào Phase 1 chưa? Hãy để tôi bắt đầu "đổ móng" dự án này!** 🚀🏗️💻
