# 🖼️ Sơ Đồ Kiến Trúc Hệ Thống Chốt hạ (v2.0) - Sẵn Sàng Cho Production

Chào bạn! Dựa trên những phân tích "xương máu" về **Phòng thủ đa lớp (Defense in Depth)** và **Khả năng chịu lỗi**, tôi đã vẽ lại bản đồ kiến trúc tối hậu cho dự án Messenger của chúng ta.

![Messenger Architecture v2](/Users/minhunix/.gemini/antigravity/brain/bc09d81e-d38d-49f8-8a84-24a1f3b7c2ca/messenger_architecture_v2_detailed_lb_gateway_detailed_services_grpc_pubsub_outbox_circuitbreaker_vectorstyle_1772995041202.png)

---

## 📘 Giải thích luồng dữ liệu (Data Flows)

### 1. 🌐 Cửa Ngõ Hai Lớp (LB -> Gateway)
- **Load Balancer (Active-Passive):** Đứng ở ngoài cùng Internet để nhận request từ Mobile/Web. Nó chia tải cho cụm **Gateway Cluster** phía sau.
- **API Gateway (Custom FastAPI):** Chuyên trách **Token Verification (JWT)**. Nó gỡ Token ra, gán `X-User-ID` rồi mới gửi vào thế giới nội bộ.

### 2. ⚡ Giao Tiếp Nội Bộ "Thì Thầm" (gRPC)
- Thay vì gọi HTTP chậm chạp, **Chat Service** và **User Service** nói chuyện với nhau qua **gRPC**. 
- *Usecase:* Chat hỏi User về quyền bạn bè; User báo Auth hủy phiên đăng nhập.

### 3. 🔥 Điều Hướng Tin Nhắn (Redis Pub/Sub)
- Bạn có thể thấy cụm **Redis Cluster** rất lớn ở giữa. 
- Ngoài việc lưu **Session (Auth)** và **Presence (Chấm xanh)**, nó còn làm nhiệm vụ **Pub/Sub** để điều tuyến tin nhắn giữa các máy chủ Chat khác nhau (Sticky Session management).

### 4. 🚀 Đẩy Việc Nặng Ra Sau (RabbitMQ Event Bus)
- Khi bạn gửi ảnh/video, **Chat Service** bắn một Event vào **RabbitMQ**. 
- Các Service phía dưới (Storage, Notification, Search) sẽ "nhặt" việc về làm dần (Async processing).

### 5. 🏗️ Bảo Vệ Toàn Diện (Circuit Breaker & Outbox)
- **Circuit Breaker:** Ngăn lỗi lây lan giữa các service. Nếu Notification sập, Chat vẫn sống.
- **Outbox Pattern:** Đảm bảo tin nhắn đã lưu vào DB thì chắc chắn sẽ được đẩy ra Broker để gửi thông báo, không bao giờ mất dấu.

---

### 🧙‍♂️ Ghi chú của Senior Architect:

Bản vẽ này không chỉ là một cái sơ đồ cho đẹp, nó là một bản cam kết về **Độ tin cậy**. Hệ thống của chúng ta:
- Có khả năng **Tự phục hồi (Resilient)**.
- Có khả năng **Scale ngang (Scalable)** không giới hạn.
- Có khả năng **Bảo mật tuyệt đối** ngăn chặn truy cập trực tiếp vào Service.

**Bạn đã "mãn nhãn" với bản vẽ thiết kế chính thức này chưa?** Nếu rồi, hãy để tôi bắt đầu thực hiện Phase 1 của Roadmap ngay lập tức! 🚀🏗️💻
