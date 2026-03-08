# 🗺️ Lộ Trình Triển Khai (Implementation Roadmap)

Chào bạn! Với tư cách là **Senior BA & Architect**, tôi chia dự án của chúng ta thành 6 giai đoạn (Phases) rõ ràng để bạn có thể nắm bắt và kiểm soát tiến độ.

---

## 🏁 Phase 1: Thiết lập hạ tầng (Infrastructure Foundation)
*   **Mục tiêu:** Xây dựng "Môi trường sống" cho các service.
*   **Công việc:**
    - Cấu hình file `docker-compose.yml` khởi tạo: PostgreSQL, Redis, RabbitMQ.
    - Thiết lập mạng nội bộ (Docker Network).
    - Cấu hình MinIO (Storage giả lập S3).

## 🚪 Phase 2: Cửa ngõ (API Gateway & Auth Service)
*   **Mục tiêu:** Thiết lập bảo mật và điều hướng.
*   **Công việc:**
    - Code **Auth Service**: Đăng ký, Đăng nhập, cấp JWT.
    - Code **API Gateway**: Tự build bằng FastAPI để xử lý Token Termination và Routing.
    - Liên kết: Gateway -> Auth.

## 👥 Phase 3: Mối quan hệ (User & Social Service)
*   **Mục tiêu:** Quản lý danh tính và bạn bè.
*   **Công việc:**
    - Code **User Service**: Quản lý Profile, Tìm kiếm người dùng.
    - Hệ thống Kết bạn/Chặn (Friend Graph).
    - Tích hợp **gRPC** để Chat Service có thể hỏi quyền bạn bè.

## 💬 Phase 4: Trái tim hệ thống (Chat & WebSockets)
*   **Mục tiêu:** Nhắn tin thời gian thực.
*   **Công việc:**
    - Code **Chat Service**: Xử lý kết nối WebSockets.
    - Quản lý trạng thái Online/Offline bằng Redis.
    - Chat 1-1, Reaction, Reply.
    - Tích hợp **RabbitMQ** để đẩy tin nhắn sang Notification Service.

## 📂 Phase 5: Đa phương tiện (Media & Personal Cloud)
*   **Mục tiêu:** Xử lý file và không gian lưu trữ cá nhân.
*   **Công việc:**
    - Code **Storage Service**: Upload/Download file qua MinIO.
    - Hệ thống "Cloud của tôi": Quản lý thư mục, phân loại file thông minh.
    - Worker xử lý nén ảnh (Async Image Processing).

## 🚀 Phase 6: Nâng cao & Tối ưu (Production Grade)
*   **Mục tiêu:** Hoàn thiện và chịu lỗi.
*   **Công việc:**
    - Triển khai **Circuit Breaker** và **Saga Pattern** cho các luồng xóa tài khoản/hủy kết bạn.
    - **Frontend React**: Build giao diện Messenger xịn xò kết nối toàn bộ API.
    - Kiểm thử chịu tải (Load Test) sơ bộ.

---

### 🧱 Các file "Nguồn sự thật" (Source of Truth) để bắt đầu Code:
Tôi sẽ bám sát vào 3 tài liệu quan trọng nhất mà chúng ta vừa tạo ra:
1.  [business_requirements.md](file:///Users/minhunix/Study/Learn_Microservice/business_requirements.md) (Nghiệp vụ - Cái gì cần làm?)
2.  [technology_business_matrix.md](file:///Users/minhunix/Study/Learn_Microservice/technology_business_matrix.md) (Công nghệ - Làm bằng gì?)
3.  [final_architecture_diagram.md](file:///Users/minhunix/Study/Learn_Microservice/final_architecture_diagram.md) (Cấu trúc - Làm như thế nào?)

Mọi dòng code tôi viết ra đều phải phục vụ cho mục tiêu trong các file này.
