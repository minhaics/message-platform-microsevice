# 🤹 Tại Sao Lại Dùng Cả Redis Pub/Sub Lẫn RabbitMQ? (Và Tại Sao Chưa Dùng Kafka?)

Chào bạn! Đây là một câu hỏi mang tính "đỉnh cấp" trong thiết kế hệ thống. Một Senior Architect thực thụ không chọn công nghệ vì nó "ngầu", mà chọn vì nó **"Đúng việc - Đúng lúc - Đúng chỗ"**.

Tại sao chúng ta lại có sự phân chia "kỳ lạ" này? Hãy cùng bóc tách lớp vỏ kỹ thuật nhé.

---

## 1. ⚡ Redis Pub/Sub: "Tay Đua Siêu Tốc" (Dùng cho Tin Nhắn Tức Thời)

**Usecase:** Truyền tin nhắn giữa các máy chủ Chat (Server-to-Server) để đẩy xuống WebSocket.

- **Đặc điểm:** Cực kỳ nhanh (nanoseconds), cực nhẹ.
- **Bản chất:** **"Fire and Forget"** (Gửi xong là thôi). Nếu máy chủ nhận bị sập đúng lúc đó, tin nhắn biến mất.
- **Tại sao lại dùng cho Chat?** 
    - Vì khi User đang online WebSocket, họ cần tốc độ bàn thờ. 
    - Nếu kết nối WebSocket bị đứt, tin nhắn Pub/Sub có "mất" cũng không sao, vì lúc đó ta sẽ chuyển sang dùng **RabbitMQ** để gửi Push Notification hoặc lưu vào DB để User xem lại sau.
    - Dùng Redis Pub/Sub để định tuyến tin nhắn giữa 10 server Chat là giải pháp **Rẻ - Nhanh - Nhẹ** nhất.

---

## 2. 🐇 RabbitMQ: "Anh Bưu Tá Tận Tâm" (Dùng cho Nghiệp Vụ Quan Trọng)

**Usecase:** Gửi Notification, Index Search, Xử lý ảnh/video.

- **Đặc điểm:** Có cơ chế **Acknowledge (Xác nhận)** và **Persistence (Lưu kho)**.
- **Bản chất:** **"Guaranteed Delivery"** (Đảm bảo phải đến). Nếu Notification Service đang bận hoặc sập, RabbitMQ sẽ giữ lại tin nhắn và chờ đến khi Service đó sống lại để đưa.
- **Tại sao không dùng Redis cho việc này?** Vì Redis không có hàng đợi bền vững (mất điện là mất sạch tin nhắn chờ). Chúng ta cần sự an toàn tuyệt đối cho việc gửi thông báo.

---

## 3. 🐘 Kafka: "Gã Khổng Lồ Lưu Trữ" (Tại sao chưa dùng?)

**Câu hỏi của bạn:** *"Tại sao không dùng Kafka làm Event Bus?"*

- **Sự thật về Kafka:** Nó không phải là Message Broker đơn thuần, nó là một **Distributed Log** (Nhật ký phân tán). Nó cực mạnh khi bạn có hàng tỷ sự kiện mỗi ngày (như log Facebook, hành vi người dùng).
- **Lý do tôi chưa đưa vào dự án này:**
    - **Quá nặng (Overkill):** Cài đặt và vận hành một cụm Kafka + Zookeeper (hoặc KRaft) tốn rất nhiều RAM và độ phức tạp cực cao.
    - **Độ trễ (Latency):** Kafka tối ưu cho throughput (lưu lượng lớn) hơn là latency (tốc độ tức thời). Với Chat, chúng ta cần tốc độ của Redis và sự linh hoạt của RabbitMQ hơn.
    - **Phức tạp:** Với quy mô dự án Messenger (prototype lên đến hàng nghìn user), RabbitMQ là "Vương đạo" vì nó hỗ trợ các mô hình routing (Exchange/Binding) cực kỳ thông minh mà Kafka không có sẵn.

---

## 💡 Tổng Kết Chiến Lược Big Tech:

| Công nghệ | Vai trò trong dự án | Tại sao chọn? |
| :--- | :--- | :--- |
| **Redis Pub/Sub** | Điều hướng tin nhắn WS | **Tốc độ.** Cần đẩy tin nhắn giữa các server Chat trong < 1ms. |
| **RabbitMQ** | Event Bus / Job Queue | **Tin cậy.** Đảm bảo thông báo và các tác vụ ngầm không bao giờ bị mất. |
| **Redis Cache** | Cache DB / Presence | **Truy xuất nhanh.** Lưu trạng thái Online và Version Token. |
| **Kafka** | *Dành cho tương lai* | Dùng khi cần làm **Big Data**, phân tích hành vi hoặc lưu Log toàn hệ thống. |

---

### 🧙‍♂️ Lời khuyên từ Senior:

Nhiều người lầm tưởng dùng 1 công cụ cho tất cả là tốt. Nhưng ở Big Tech, chúng ta dùng **"Polyglot Messaging"**:
- Việc bạn tách **Redis Pub/Sub** cho Chat và **RabbitMQ** cho Notification là một thiết kế **Cực kỳ chuyên nghiệp**. Nó giúp hệ thống của bạn không bị "lỗi đơn điểm" (Single Point of Failure). Nếu RabbitMQ quá tải, luồng chat WebSocket (qua Redis) vẫn chạy vù vù!

**Bạn đã thấy sự kết hợp "Song kiếm hợp bích" giữa Redis và RabbitMQ thông minh đến mức nào chưa?** 🚀🏗️💻
