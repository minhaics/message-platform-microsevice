# 🧭 API Gateway Routing & Các Khái Niệm Microservices Nâng Cao

Chào bạn! Câu hỏi của bạn rất thực tế. Hãy cùng tôi giải mã "Bộ não điều phối" của hệ thống và những công cụ giúp Microservices không bị sụp đổ.

---

## 1. User chưa có tài khoản thì Gateway điều hướng đi đâu?

Khi bạn gõ `messenger.com` và nhấn "Đăng ký":

1.  **Frontend (React):** Hiển thị màn hình Đăng ký. Khi bạn nhấn nút "Submit", nó gửi một Request tới địa chỉ: `http://api.messenger.com/auth/register`.
2.  **API Gateway (Nginx/Kong):** Nó nhìn vào cái **Đường dẫn (Path)** của Request:
    -   Gateway có một bảng quy tắc (Routing Table): 
        -   Nếu URL bắt đầu bằng `/auth/` -> Đẩy sang **Auth Service**.
        -   Nếu URL bắt đầu bằng `/chat/` -> Đẩy sang **Chat Service**.
        -   Nếu URL bắt đầu bằng `/users/` -> Đẩy sang **User Service**.
3.  **Hành động:** Gateway thấy `/auth/register`, nó lập tức "ném" Request này sang **Auth Service**. Auth Service nhận được, kiểm tra dữ liệu và lưu vào Database.

**=> Kết luận:** Gateway điều hướng dựa trên **URL Path**, chứ không quan tâm User đã có tài khoản hay chưa. Việc kiểm tra tài khoản là nhiệm vụ của **Auth Service** nằm phía sau Gateway.

---

## 2. 5 Khái niệm "Phải biết" trong Microservices (Ngoài Service Discovery)

Để vận hành một hệ thống lớn như Messenger, chỉ có Service Discovery là chưa đủ. Bạn sẽ nghe thấy các thuật ngữ này:

### A. API Gateway (Người gác cổng)
- Như đã nói ở trên, nó làm nhiệm vụ **Routing** (Điều hướng), **Rate Limiting** (Chặn nếu ai đó gọi quá nhanh), và **Authentication** (Kiểm tra Token sơ bộ).

### B. Circuit Breaker (Cầu chì)
- **Vấn đề:** Nếu Service Chat đột ngột bị "treo" và phản hồi cực chậm.
- **Giải pháp:** Circuit Breaker sẽ "ngắt điện". Nó chặn mọi cuộc gọi tới Chat Service trong 30 giây để Chat Service có thời gian "hồi phục", thay vì để hàng ngàn Request dồn ứ làm sập cả hệ thống.

### C. Saga Pattern (Giao dịch liên service)
- **Vấn đề:** Bạn kết bạn với một người. Cần cập nhật DB ở **User Service** VÀ gửi thông báo ở **Notification Service**. Nếu bước 1 thành công nhưng bước 2 thất bại thì sao?
- **Giải pháp:** Saga quản lý các bước này. Nếu bước 2 lỗi, nó sẽ tự động chạy một lệnh "Bù đắp" (Compensating Transaction) để xóa kết bạn ở bước 1, đảm bảo dữ liệu luôn đồng nhất.

### D. Observability (Giám sát & Log tập trung)
- **Vấn đề:** Có 10 services, lỗi xảy ra ở đâu?
- **Giải pháp:** 
    - **Log tập trung (ELK Stack):** Gom tất cả Log về một chỗ.
    - **Tracing (Jaeger/Zipkin):** Theo dõi một yêu cầu đi qua bao nhiêu service (Ví dụ: Request đi từ Gateway -> Auth -> Chat -> Redis).

### E. Message Broker (RabbitMQ/Kafka)
- **Giao tiếp bất đồng bộ:** Chat xong thì ném một "tin nhắn" vào hàng đợi. Notification Service rảnh thì lấy ra gửi. Hai service không cần phải "đợi" nhau (Decoupling).

---

## 💡 Tổng kết Flow cho User mới:

1. **User (Mới)** -> Gọi `POST /auth/register`.
2. **Gateway** -> Thấy `/auth/`, điều hướng tới **Auth Service**.
3. **Auth Service** -> Tạo tài khoản, trả về `Success`.
4. **User** -> Gọi `POST /auth/login`.
5. **Gateway** -> Vẫn điều hướng tới **Auth Service**.
6. **Auth Service** -> Kiểm tra Pass, trả về **JWT Token**.
7. **User** -> Cầm Token gọi `GET /chat/history`.
8. **Gateway** -> Thấy `/chat/`, điều hướng tới **Chat Service**.

Bạn đã thấy "luồng đi" của một người dùng mới từ lúc "vô danh" đến lúc "có danh tính" chưa? Nếu rồi, hãy để tôi bắt đầu **Code Show-hand** toàn bộ hệ thống này nhé! 🚀🏗️💻
