# 🔄 Phân Tích Saga & Outbox: Sự Nhất Quán Trong Hệ Thống Phân Tán

Chào bạn! Trong Microservices, bài toán "Nhất quán dữ liệu" (Data Consistency) là một cái bẫy chết chóc. Làm sao để khi một User xóa tài khoản ở User Service, thì thông tin đó cũng **phải chắc chắn** được cập nhật ở Auth Service và Chat Service? **Saga Pattern** và **Outbox Pattern** chính là hai "Vị cứu tinh" của chúng ta.

---

## 🏗️ 1. Saga Pattern (Hành Trình Dài / Chuỗi Giao Dịch)
- **Usecase:** Xóa tài khoản người dùng (Account Deletion).
- **Thử thách:** User xóa Profile ở User Service (xong) -> Auth Service xóa Refresh Token (đang làm) -> Chat Service xóa tin nhắn (lỗi mạng chết). **Kết quả:** Profile mất nhưng tin nhắn vẫn còn. User "ma" vẫn tồn tại.
- **Giải pháp (Choreography Saga):** Chúng ta dùng chuỗi sự kiện:
    1. **User Service:** Xóa Profile trong DB của nó, bắn sự kiện `ACCOUNT_DELETED` vào RabbitMQ.
    2. **Auth Service:** Nghe sự kiện, xóa Token, bắn tiếp sự kiện `TOKENS_CLEARED`.
    3. **Chat Service:** Nghe sự kiện thứ 2, xóa tin nhắn. Xong!
- **Cơ chế "Hoàn tác" (Compensation):** Nếu Chat Service lỗi, nó bắn sự kiện `CLEANUP_FAILED`. User Service nghe thấy và sẽ "rollback" (khôi phục tạm thời hoặc đánh dấu lỗi) dữ liệu để kỹ sư kiểm tra.

## 📤 2. Outbox Pattern (Đảm Bảo Gửi Tin Nhắn Tin Cậy)
- **Usecase:** Gửi tin nhắn đảm bảo thông báo.
- **Thử thách:** Chat Service lưu tin nhắn vào DB. Ngay sau đó nó định bắn tin vào RabbitMQ để Notification gửi Push. Nhưng **đúng lúc đó** mạng chập chờn, không bắn được tin vào RabbitMQ. 
- **Hậu quả:** Tin nhắn đã lưu vào DB nhưng đối phương không bao giờ nhận được thông báo rung điện thoại.
- **Giải pháp:** Chúng ta sử dụng bảng `Outbox` trong chính Database của Chat Service.
    1. Trong 1 giao dịch DB (Transaction), Chat Service vừa lưu tin nhắn vào bảng `messages`, vừa lưu 1 bản ghi vào bảng `outbox`.
    2. Một worker nhỏ (Outbox Poller) đọc bảng `outbox` và đẩy tin nhắn vào RabbitMQ. Đẩy xong mới xóa bản ghi trong `outbox`.
- **Kết quả:** Kể cả khi RabbitMQ sập, tin nhắn vẫn nằm chờ trong bảng `outbox` để được gửi lại ngay khi Broker online trở lại.

## 3. 🤝 Sự Kết Hợp: Saga + Outbox (Chuẩn Big Tech)
- **Cấu trúc:** Saga dùng để điều phối luồng làm việc giữa các service, còn Outbox dùng để đảm bảo các bước trong Saga luôn được truyền đi một cách tin cậy 100%.
- **Usecase:** Khi User "Hủy kết bạn". 
    - User Service xóa bạn bè -> Lưu lệnh vào Outbox -> Outbox ném vào RabbitMQ -> Chat Service nghe để xóa Cache bạn bè.

## 4. 🧪 Saga Orchestration (Dành Cho Quy Trình Cực Kỳ Phức Tạp)
- **Cơ chế:** Khi có quá nhiều service tham gia (5+ service), chúng ta dùng một "Người nhạc trưởng" (Orchestrator). Service này dùng gRPC để ra lệnh cho từng service con và theo dõi trạng thái của toàn bộ hành trình.

---

### 🧙‍♂️ Ghi chú của Senior Architect:

Tại Messenger, chúng ta sẽ bắt đầu bằng **Choreography Saga** kết hợp với **Outbox Pattern**. Đây là mô hình cân bằng nhất giữa độ phức tạp và hiệu quả. Nó giúp hệ thống của bạn không bao giờ rơi vào trạng thái "dữ liệu một nơi, một nẻo".

**Saga và Outbox giúp dữ liệu của bạn luôn "Đúng và Đủ" trên mọi phương diện!** 🚀🏗️💻
