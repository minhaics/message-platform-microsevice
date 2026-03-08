# 🌊 Luồng Giao Tiếp Toàn Hệ Thống (System Design Flow)

Chào bạn! Để giúp bạn hết mơ hồ, tôi sẽ mô tả **Hành trình của một dữ liệu** từ lúc bạn nhấn nút trên điện thoại cho đến khi nó xuất hiện ở máy người khác. 

Hệ thống của chúng ta là một "Đội quân" gồm nhiều Service hiệp đồng tác chiến.

---

## 📸 1. Sơ đồ luồng (Sequence Diagram)

Dưới đây là luồng đi của 3 hành động quan trọng nhất:

```mermaid
sequenceDiagram
    autonumber
    actor User as Users (React)
    participant GTW as API Gateway (Nginx)
    participant Auth as Auth Service
    participant UserS as User Service
    participant Chat as Chat Service (WS)
    participant Redis as Redis (Presence)
    participant Broker as RabbitMQ
    participant Notify as Notify Service

    Note over User, Notify: Luồng 1: Đăng nhập & Lấy danh tính
    User->>GTW: POST /auth/login (User/Pass)
    GTW->>Auth: Chuyển yêu cầu Login
    Auth-->>User: Trả về JWT Token (Thẻ ID)

    Note over User, Notify: Luồng 2: Kết nối & Nhắn tin thời gian thực
    User->>GTW: WS Kết nối /chat/ws (Kèm Token)
    GTW->>Chat: Duy trì kết nối "sống" (WebSocket)
    Chat->>Redis: Đánh dấu User "Online"
    
    User->>Chat: Gửi tin nhắn: "Chào bạn!"
    Chat->>Chat: Lưu tin nhắn vào Message DB
    
    alt Đối phương Online
        Chat->>User: Đẩy tin nhắn qua Socket tới máy người nhận
    else Đối phương Offline
        Chat->>Broker: Bắn tin vào hàng đợi "Notify"
        Broker->>Notify: Lấy tin nhắn từ hàng đợi
        Notify-->>User: Đẩy Push Notification (Pop-up điện thoại)
    end
```

---

## 📘 Giải thích chi tiết từng bước (Flow)

### Bước 1: Đăng nhập - "Lấy căn cước công dân"
- Bạn gửi User/Pass tới **Auth Service** qua **Gateway**.
- Auth Service cấp cho bạn một cái **JWT (Token)**. 
- Từ bây giờ, mọi yêu cầu bạn gửi đi đều phải kẹp cái Token này theo.

### Bước 2: Duy trì Online - "Báo danh"
- Khi bạn mở App, **Chat Service** mở một "đường ống" (WebSocket) thông suốt tới máy bạn qua Gateway.
- Chat Service lập tức ghi vào **Redis**: *"User A đang Online ở đường ống số #123"*. 
- Nhờ vậy, khi ai đó nhìn vào danh sách bạn bè, họ thấy bạn có **Chấm xanh**.

### Bước 3: Gửi tin nhắn - "Vận chuyển hỏa tốc"
- Bạn nhấn "Gửi": Tin nhắn chạy qua "đường ống" WebSocket tới **Chat Service**.
- **Chat Service** làm 2 việc song song:
    1. Lưu ngay tin nhắn vào **Database** (để sau này còn xem lại lịch sử).
    2. Hỏi **Redis**: *"Người nhận (User B) có đang Online không?"*

### Bước 4: Điều phối thông minh (Logic rẽ nhánh)
- **Nếu User B Online:** Chat Service thấy đường ống của B đang mở, nó "thả" tin nhắn vào đó. B nhận được tin nhắn ngay lập tức (Real-time).
- **Nếu User B Offline:** Chat Service không đợi nữa. Nó ném một yêu cầu vào **RabbitMQ**.
    - **RabbitMQ** (như một bưu cục) giữ yêu cầu đó.
    - **Notification Service** thấy có việc, nó lấy yêu cầu ra và gửi thông báo (Push) tới điện thoại của B.

---

## 📂 2. Luồng Cloud cá nhân (File Management Flow)

Khi bạn gửi một File vào "Cloud của tôi":
1. **Frontend** gửi File tới **Storage Service**.
2. **Storage Service** lưu file vào **Local Disk** hoặc **MinIO (S3)**.
3. **Storage Service** ghi thông tin: "User A vừa gửi file ảnh abc.jpg" vào Database.
4. **React Frontend** nhận được tín hiệu thành công, cập nhật giao diện quản lý file của bạn.

---

## 🎨 3. Tại sao Flow này lại "Đỉnh"?

- **Tính độc lập:** Nếu `Notification Service` bị nghẽn (do gửi quá nhiều thông báo), việc bạn `Chat` vẫn diễn ra bình thường. Tin nhắn chỉ nằm chờ ở `RabbitMQ`, khi nào `Notification` rảnh thì nó làm.
- **Tính tốc độ:** Dùng `Redis` để check Online/Offline mất chưa tới 1ms, giúp việc đẩy tin nhắn nhanh như chớp.

**Bạn đã hình dung rõ hơn về "dây chuyền sản xuất" của hệ thống chưa?**
Nếu rồi, hãy cho tôi một cái gật đầu để tôi bắt đầu **Code Show-hand** toàn dự án cho bạn chạy thử nhé! 🚀🏗️💻
