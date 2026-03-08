# 🏗️ Sơ Đồ Thiết Kế Hệ Thống & Giải Mã Vận Hành (DevOps)

Chào bạn! Với tư cách là **Giáo sư CS & Architect**, tôi sẽ vẽ bức tranh toàn cảnh để bạn xóa tan sự mơ hồ.

---

## 1. Sơ Đồ Kiến Trúc Messenger (Architecture Diagram)

Đây là cách các "bánh răng" trong hệ thống của chúng ta khớp với nhau:

```mermaid
graph TD
    %% Frontend và Gateway
    User([Khách hàng - React App]) -- HTTPS/WSS --> Gateway[Nginx API Gateway]

    %% Microservices
    Gateway -- /auth --> AuthService[Auth Service]
    Gateway -- /users --> UserService[User Service]
    Gateway -- /chat --> ChatService[Chat Service - WebSockets]
    Gateway -- /storage --> StorageService[Storage Service]
    Gateway -- /search --> SearchService[Search Service]

    %% Databases & Storage
    AuthService --> AuthDB[(PostgreSQL - Auth)]
    UserService --> UserDB[(PostgreSQL - User)]
    ChatService --> MessageDB[(MongoDB - Messages)]
    
    %% Infrastructure Components
    ChatService <--> Redis[(Redis - Presence/Cache)]
    ChatService -- "Gửi Event" --> RabbitMQ{RabbitMQ Broker}
    RabbitMQ -- "Lấy Event" --> NotifyService[Notification Service]
    
    %% Storage Backends
    StorageService -- "Mode 1" --> LocalFS[/Local File System/]
    StorageService -- "Mode 2" --> MinIO[(MinIO - S3 Emulation)]
```

---

## 2. DevOps Làm Gì Khi Deploy? (Giải Mã Sự Mơ Hồ)

Hãy tưởng tượng **Code của bạn là một chiếc xe hơi**, còn **DevOps là người xây dựng đường cao tốc, trạm xăng và biển báo**.

| Công việc của Dev (Bạn) | Công việc của DevOps (Vận hành) |
| :--- | :--- |
| Viết code xử lý logic `Send Message`. | Xây dựng đường ống **CI/CD**: Tự động lấy code mới nhất, build thành Docker Image và đẩy lên Server. |
| Định nghĩa các biến môi trường (Environment Variables). | **Cấu hình (Config Management):** Bơm các giá trị thật (Mật khẩu DB thật, IP thật) vào các biến đó khi app chạy. |
| Viết endpoint `/health` để báo trạng thái. | **Giám sát (Monitoring):** Cài đặt hệ thống để nếu Service Chat chết, nó tự khởi động lại (Self-healing) hoặc báo động qua Telegram. |
| Đảm bảo WebSockets chạy được local. | **Cân bằng tải (Load Balancing):** Nếu có 1 triệu người dùng, DevOps sẽ bật 10 cái bản sao (Replicas) của Chat Service và chia đều traffic. |

---

## 3. "Không Hardcode API" nghĩa là gì? (Service Discovery)

Đây là điểm bạn đang thấy khó hiểu. Hãy xem ví dụ thực tế này:

### ❌ CÁCH LÀM SAI (Hardcode):
Trong code của `ChatService`, bạn viết:
```python
# Gọi sang Auth Service để kiểm tra Token
auth_url = "http://192.168.1.50:8001/verify" 
```
**Tại sao sai?** Vì khi lên Production, DevOps có thể chuyển Auth Service sang một máy chủ khác có IP là `10.0.0.5`. Bạn sẽ phải vào sửa code và deploy lại? **KHÔNG ĐƯỢC.**

### ✅ CÁCH LÀM ĐÚNG (Service Discovery qua DNS/Environment):
Trong code, bạn viết:
```python
import os
# Lấy tên host từ biến môi trường do DevOps cấu hình
AUTH_HOST = os.getenv("AUTH_SERVICE_URL", "http://auth-service")
auth_url = f"{AUTH_HOST}/verify"
```

**Tại sao đúng?** 
1. **Linh hoạt:** Ở máy bạn (Local), DevOps cấu hình `AUTH_SERVICE_URL=http://localhost:8001`.
2. **Production:** DevOps cấu hình `AUTH_SERVICE_URL=http://auth-service.production.local`.
3. **Service Discovery:** Khi bạn gọi tới cái tên `auth-service`, hệ thống mạng nội bộ của Docker hoặc Kubernetes (do DevOps setup) sẽ tự động biết cái tên đó đang tương ứng với IP nào hiện tại.

**=> Code của bạn chỉ cần biết cái "TÊN", còn cái "ĐỊA CHỈ THỰC" là việc của DevOps.**

---

### 🚀 Tiếp theo...
Tôi sẽ bắt đầu hiện thực hóa sơ đồ trên thành code thật. Bạn sẽ thấy sức mạnh của việc tách biệt Code và Cấu hình thông qua Docker Compose.

**Bạn đã sẵn sàng để xem bản Prototype đầu tiên chưa?**
