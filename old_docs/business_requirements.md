# 📄 Bản Đặc Tả Yêu Cầu Nghiệp Vụ Toàn Diện (BRD v2.0)
**Dự án:** Fast-Messenger Microservices (Fullstack)  
**Vị trí:** Senior BA & System Architect  
**Trạng thái:** Chốt yêu cầu cuối cùng (Không cắt giảm)

---

## 🏗️ 1. Kiến Trúc Tổng Quan (System Architecture)
Hệ thống được xây dựng trên mô hình **Microservices** hoàn chỉnh, giao tiếp thông báo qua **Message Broker (RabbitMQ)**, lưu trữ cache trạng thái qua **Redis**, và sử dụng **API Gateway (Nginx)** làm cửa ngõ duy nhất.

---

## 🛠️ 2. Danh Sách Các Microservices & Tính Năng Chi Tiết

### A. Auth Service (Hệ thống xác thực tập trung)
*   **Đăng ký & Đăng nhập:** Email/Mật khẩu với mã hóa Argon2/Bcrypt.
*   **Quản lý phiên (Session):** Cấp phát Access Token (JWT) và Refresh Token.
*   **Bảo mật:** Cơ chế thu hồi token (Token Revocation) khi Logout.

### B. User & Social Service (Quan hệ người dùng)
*   **Hồ sơ cá nhân:** Ảnh đại diện (Avatar), Tên hiển thị, Trạng thái (Bio).
*   **Tìm kiếm:** Tìm người dùng theo Email hoặc Tên chính xác/gần đúng.
*   **Hệ thống Bạn bè:** 
    *   Gửi yêu cầu kết bạn.
    *   Danh sách lời mời chờ xác nhận.
    *   Đồng ý/Từ chối kết bạn.
    *   Hủy kết bạn/Chặn người dùng.
*   **Nhắn tin cho chính mình (Self-Messaging):** Hệ thống tự động khởi tạo một cuộc hội thoại cá nhân (Cloud của tôi).

### C. Chat & Interaction Service (Lõi nhắn tin thời gian thực)
*   **Kết nối:** Giao thức WebSockets (WS) duy trì trạng thái Full-duplex.
*   **Tin nhắn văn bản:** Chat 1-1 với độ trễ thấp (<100ms).
*   **Gửi Đa phương tiện (Multimedia):**
    *   Hỗ trợ Ảnh (.jpg, .png, .gif).
    *   Hỗ trợ Video (.mp4, .mov).
    *   Hỗ trợ Files tài liệu (.pdf, .zip, .docx).
*   **Phản hồi (Reactions):** Thả biểu cảm cảm xúc (Thả tim, HaHa, Phẫn nộ, Thích) trên từng tin nhắn.
*   **Trả lời (Reply):** Trích dẫn nội dung tin nhắn cũ (Text/Media) để phản hồi theo ngữ cảnh.
*   **Thu hồi (Recall):** Xóa tin nhắn ở cả 2 phía (Người gửi và Người nhận).
*   **Tin nhắn xem 1 lần (View-once):** Media (Ảnh/Video) sẽ tự động biến mất và bị xóa khỏi bộ nhớ sau khi người nhận đã xem xong.
*   **Trạng thái tin nhắn:** 
    *   Đang gửi (Pending)
    *   Đã gửi đến Server (Sent)
    *   Đã nhận trên thiết bị đối phương (Delivered)
    *   Đã xem (Seen/Read).

### D. Personal Cloud & Smart Storage (Lưu trữ cá nhân thông minh)
*   **Không gian Cloud (Zalo Cloud Style):** Tích hợp trực tiếp từ khung chat "Cloud của tôi".
*   **Phân loại tệp thông minh (Smart Categorization):** 
    - Tự động nhận diện và phân loại tệp ngay khi gửi:
        - **Mục Media:** Ảnh và Video.
        - **Mục Files:** Tài liệu (pdf, docx, zip...).
        - **Mục Links:** Các liên kết web được lưu lại.
        - **Mục Music:** Các tệp âm thanh/mp3.
*   **Quản lý & Tìm kiếm:** Người dùng có thể lọc nhanh theo loại tệp để tìm lại dữ liệu đã lưu một cách dễ dàng, không cần tạo thư mục thủ công.
*   **Lưu trữ Generic (Generic Storage):**
    *   **Mode 1 (Local):** Lưu trữ trực tiếp trên ổ đĩa máy chủ (Host FS) thông qua Docker Volume.
    *   **Mode 2 (S3/MinIO):** Lưu trữ chuẩn Object Storage dùng MinIO (Giả lập S3 trên máy) hoặc AWS S3 thật.

### E. Search Service (Tìm kiếm nâng cao)
*   **Tìm kiếm toàn cục (Global Search):** Một ô Search duy nhất tìm thấy Người dùng, Tin nhắn và File.
*   **Tìm kiếm trong hội thoại:** Tìm từ khóa trong lịch sử chat cũ của một người cụ thể.
*   **Lọc dữ liệu:** Tìm theo loại file (chỉ tìm ảnh, chỉ tìm file pdf) trong kho lưu trợ.

### F. Presence & Notification Service (Trạng thái và Thông báo)
*   **Real-time Presence:** Trạng thái Online (chấm xanh) và Offline (Last seen) dựa trên Redis.
*   **Thông báo (Push Notification):** 
    *   Sử dụng RabbitMQ làm hàng đợi để không treo hệ thống.
    *   Bắn thông báo Browser/Mobile khi có tin nhắn mới hoặc Reaction mới.

---

## 🎨 3. Yêu Cầu Frontend (React - Vite)
*   **Giao diện:** Modern UI (giống Messenger), hỗ trợ Dark mode/Light mode.
*   **Công nghệ:** React 18+, Tailwind CSS cho styling, Lucide React cho icons.
*   **Trải nghiệm khách hàng:** 
    *   Infinite Scroll cho lịch sử chat (tải thêm khi cuộn lên).
    *   Optimistic UI (Cập nhật tin nhắn ngay khi nhấn gửi trước khi Server phản hồi).
    *   Hiệu ứng mượt mà (Framer Motion).

---

## 4. Yêu Cầu Phi Chức Năng & Vận Hành (Non-functional Requirements)
*   **Hiệu năng (Performance):** 
    - Tin nhắn 1-1 phải được đẩy đi trong < 100ms.
    - Thời gian phản hồi API (Latancy) < 200ms cho 95% yêu cầu.
*   **Khả năng mở rộng (Scalability):** 
    - Thiết kế theo hướng Stateless để dễ dàng scale ngang (Horizontal Scaling).
    - Hỗ trợ ít nhất 10,000 kết nối WebSocket đồng thời trên một cluster nhỏ.
*   **Tính sẵn sàng cao (High Availability):**
    - Sử dụng Circuit Breaker để ngăn chặn lỗi dây chuyền (Cascading failures).
    - RabbitMQ phải đảm bảo tính bền vững (Persistence) để không mất tin nhắn khi server sập.
*   **Bảo mật & Xác thực:** 
    - Toàn bộ lưu lượng qua Internet phải dùng HTTPS/WSS.
    - API Gateway chịu trách nhiệm xác thực tập trung (Token Termination).
    - Cơ chế băm mật khẩu Argon2/Bcrypt chuẩn công nghiệp.
*   **Quản lý cấu hình & Cloud-Native:**
    - Tuân thủ nguyên tắc 12-Factor App (Cấu hình qua Environment Variables).
    - Đóng gói Docker chuẩn hóa để sẵn sàng di chuyển lên K8s (Cloud-Ready).
*   **Khả năng giám sát (Observability):**
    - Centralized Logging (Gom log tập trung).
    - Distributed Tracing (Theo dõi hành trình của một request qua nhiều service).

*   **Quản lý cấu hình (Configuration Management):**
    - Tuyệt đối KHÔNG hardcode địa chỉ API, IP hay mật khẩu vào mã nguồn.
    - Sử dụng **Biến môi trường (Environment Variables)** cho toàn bộ cấu hình.
    - Đảm bảo Code có khả năng đọc cấu hình linh hoạt từ bên ngoài.
    
*   **Khả năng Cloud-Native (Docker/K8s Ready):**
    - Đóng gói toàn bộ service bằng Docker.
    - Môi trường chạy linh hoạt: Ở Docker Compose, các giá trị được "bơm" vào qua file cấu hình; ở Kubernetes, được "bơm" vào qua ConfigMap/Secret. Code không bao giờ phải sửa đổi khi di chuyển môi trường

*   **Log:** Tập trung Log để dễ Debug giữa các service.
*   **Triển khai:** Toàn bộ hệ thống chạy qua 1 file `docker-compose.yml`."


## 🏗️ 5. Chiến Lược Công Nghệ (Technical Stack)
- **Backend:** FastAPI (Python 3.12+), gRPC.
- **Database:** PostgreSQL (Relational), Redis (NoSQL/Cache).
- **Messaging:** RabbitMQ.
- **Storage:** MinIO (Local S3).
- **Frontend:** React (Vite), Tailwind CSS, Socket.io-client.
- **Gateway:** Nginx hoặc Custom FastAPI Gateway.

---

> [!IMPORTANT]
> **Cam kết từ Senior Architect:** Tôi sẽ thực hiện dự án này dựa trên các tiêu chuẩn Big Tech, đảm bảo code sạch, kiến trúc bền vững và có khả năng mở rộng thực tế.

> **Cam kết từ Senior Architect:** Tôi sẽ build bản mẫu này với **toàn bộ** các tính năng nêu trên, không cắt bớt bất kỳ chi tiết nào. Sau khi hoàn thành, tôi sẽ dạy bạn cách tự tay code lại từng phần một cách khoa học nhất."