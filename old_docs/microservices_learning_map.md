# 🗺️ Bản Đồ Tư Duy Microservices: Dev vs. DevOps (Dành cho Dự Án Messenger)

Chào bạn! Với tư cách là **Giáo sư CS**, tôi sẽ giúp bạn phân loại các khái niệm "hỗn loạn" này vào các ngăn kéo ngăn nắp. Đây là kiến thức nền tảng để bạn có thể làm việc trong các tập đoàn công nghệ lớn.

---

## 1. Phân Loại Khái Niệm Theo Trách Nhiệm

Tôi chia làm 3 nhóm chính: **Nhóm Dev (Code)**, **Nhóm DevOps (Infrastructure)**, và **Nhóm Giao Thoa (Cần cả hai)**.

### 🧩 Nhóm 1: THUẦN CODE (Người Lập Trình Phải Biết)
*Những thứ này bạn phải gõ phím để tạo ra logíc nghiệp vụ.*

1.  **gRPC / REST:** Giao thức giao tiếp. Bạn phải định nghĩa "File Protocol" (.proto) và viết hàm gọi API.
2.  **Saga Pattern:** Quản lý giao dịch liên service. Bạn phải viết code để "Rollback" (hành động bù đắp) khi một bước trong quy trình bị lỗi.
3.  **Database per Service:** Nguyên tắc mỗi service một DB. Bạn phải tự thiết kế Schema sao cho service này không "đụng" vào DB service kia.
4.  **CQRS (Command Query Responsibility Segregation):** Tách biệt code Ghi dữ liệu và code Đọc dữ liệu (Dùng khi hệ thống chat có hàng tỷ tin nhắn).

### 🏗️ Nhóm 2: THUẦN DEVOPS (Kỹ Sư Vận Hành Setup)
*Bạn không cần code những thứ này, nhưng bạn cần biết chúng đang "bao bọc" code của bạn.*

1.  **Service Mesh (Ví dụ: Istio):** Một lớp mạng điều khiển hành vi của các service mà không cần sửa code.
2.  **Orchestration (Kubernetes/K8s):** Quản lý vòng đời container (Auto-scaling, Self-healing).
3.  **CI/CD Pipeline:** Tự động hóa việc đưa code từ máy bạn lên Server.
4.  **Service Discovery (Server-side):** Hệ thống tự động gán tên DNS cho các service.

### 🤝 Nhóm 3: GIAO THOA (Dev Chuẩn Bị - DevOps Triển Khai)
*Đây là nhóm dễ gây nhầm lẫn nhất.*

1.  **Circuit Breaker (Cầu chì):**
    -   *Dev:* Viết code "Fallback" (Nếu sập thì báo gì cho User).
    -   *DevOps:* Cài đặt thông số "Ngắt" ở tầng Service Mesh (Istio).
2.  **Observability (Giám sát):**
    -   *Dev:* Viết lệnh `Log` (Ghi nhật ký) và `Metrics` (Số lượng tin nhắn gửi đi).
    -   *DevOps:* Cài đặt hệ thống gom Log (ELK Stack) và Graph (Grafana) để hiển thị.
3.  **Message Broker (RabbitMQ/Kafka):**
    -   *Dev:* Viết code "Đẩy tin" (Producer) và "Nhận tin" (Consumer).
    -   *DevOps:* Setup Cluster RabbitMQ để đảm bảo hàng đợi không bao giờ bị nghẽn.

---

## 2. Áp Dụng (User Cases) Trong Dự Án Messenger

| Khái niệm | User Case Cụ Thể Trong Messenger | Giai đoạn thực hiện |
| :--- | :--- | :--- |
| **gRPC** | Khi **Chat Service** hỏi **User Service**: "Hai người này có phải bạn bè không?". | **Dev** (Code giao tiếp nội bộ) |
| **RabbitMQ** | Khi bạn gửi tin nhắn, hệ thống đẩy vào hàng đợi để **Notification Service** gửi Push. | **Dev** (Code đẩy/nhận) |
| **Circuit Breaker**| Nếu **Storage Service** (Lưu ảnh) bị treo, Chat vẫn chạy được (chỉ là không gửi được ảnh). | **Dev** (Code fallback) |
| **Saga Pattern** | Khi bạn **Xóa tài khoản**, hệ thống phải xóa cả ở Auth, Profile và Tin nhắn. | **Dev** (Code rollback) |
| **Observability** | Khi User báo "Tôi gửi tin nhưng bạn tôi không nhận được", ta tìm log của chuỗi request đó. | **Cả hai** (Log & Graph) |
| **Service Mesh** | Tự động mã hóa mọi cuộc gọi giữa Chat và Auth để hacker không xem lén được. | **DevOps** (Setup Istio) |

---

## 💡 Khái niệm "Chốt hạ" bạn cần nắm: **Stateful vs Stateless**

- **Stateless (Service của chúng ta):** App có thể bật/tắt thoải mái mà không sợ mất dữ liệu vì dữ liệu nằm hết ở DB.
- **Stateful (Database/Redis):** Phải bảo vệ cực kỳ nghiêm ngặt vì nếu mất nó là mất hết.

---

### 🧙‍♂️ Lời khuyên của Giáo sư CS:

Dự án Messenger của chúng ta sẽ thực hiện 100% phần **DEV** và giả lập phần **DEVOPS** bằng Docker Compose. Bạn sẽ được học cách viết code chuẩn để sau này khi dự án của bạn có ông DevOps nhảy vào, ông ấy chỉ cần lắp thêm "vỏ" Service Mesh hay Kubernetes là hệ thống sẽ biến thành siêu cấp ngay lập tức.

**Tôi sẽ tạo file này thành bộ tài liệu học tập chính thức cho bạn.** Bạn đã sẵn sàng để tôi bắt đầu **Code Show-hand** chưa? 🚀🏗️💻
