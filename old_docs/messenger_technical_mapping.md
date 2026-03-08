# 🛠️ Đặc Tả Kỹ Thuật Chuyên Sâu: Messenger Microservices Mapping

Chào bạn! Với tư cách là **Senior Fullstack Engineer**, tôi sẽ "giải phẫu" hệ thống Messenger của chúng ta và chỉ ra chính xác nơi mà các "vũ khí hạng nặng" được sử dụng. Đây là cách mà các kỹ sư tại Meta hay Google tư duy khi xây dựng hệ thống.

---

## 1. gRPC (Internal Communication - Siêu Tốc Độ)
gRPC sẽ thay thế REST cho toàn bộ giao tiếp "ngầm" giữa các service nội bộ.

*   **Usecase 1 - Kiểm tra bạn bè:** Khi User A gửi tin cho User B, **Chat Service** phải gọi sang **User Service** để hỏi: *"Hai người này có phải là bạn bè hay người lạ?"*. Dùng gRPC giúp việc này diễn ra trong vài mili giây, User cảm thấy như không có độ trễ.
*   **Usecase 2 - Đồng bộ hồ sơ:** Khi **Search Service** cần lấy thông tin tên hiển thị và avatar từ **User Service** để trả về kết quả tìm kiếm cho người dùng.

---

## 2. Message Broker (RabbitMQ - Xử Lý Bất Đồng Bộ)
Giúp hệ thống "đùn đẩy" việc nặng ra phía sau để tập trung vào tốc độ Chat.

*   **Usecase 1 - Thông báo đẩy (Push Notification):** Khi tin nhắn được gửi thành công, Chat Service bắn một Event vào RabbitMQ. **Notification Service** lấy ra và gọi tới Firebase (FCM) hoặc Apple (APNs) để báo rung điện thoại.
*   **Usecase 2 - Xử lý đa phương tiện (Media Processing):** Sau khi bạn gửi ảnh 10MB, **Storage Service** lưu file gốc rồi bắn Event vào RabbitMQ. Một "Worker" sẽ lấy ảnh đó ra để **nén lại** thành ảnh xem trước (Thumbnail) cho nhẹ máy.
*   **Usecase 3 - Trạng thái đã xem (Seen Receipts):** Khi bạn đọc tin nhắn, một event được ném vào Queue để cập nhật trạng thái đã xem cho hàng loạt tin nhắn cùng lúc mà không làm treo UI.

---

## 3. Circuit Breaker (Cầu Chì - Chịu Lỗi Tuyệt Đối)
Đảm bảo một service chết không làm sập cả hệ thống.

*   **Usecase 1 - Notification Service bị nghẽn:** Nếu dịch vụ thông báo bên thứ 3 (như OneSignal/Firebase) bị chậm, **Chat Service** sẽ "ngắt cầu chì". Kết quả: Bạn vẫn Chat bình thường (Save vào DB ok), chỉ là đối phương chưa nhận được Push. UI sẽ báo: *"Tin nhắn đã gửi (Thông báo đang chờ xử lý)"*.
*   **Usecase 2 - Search Service quá tải:** Nếu hàng triệu người cùng tìm kiếm tin nhắn cũ làm Search Service chạy 100% CPU. Circuit Breaker sẽ chặn tính năng Search lại để dành tài nguyên cho tính năng Chat (quan trọng hơn).

---

## 4. Saga Pattern (Distributed Transactions - Đồng Nhất Dữ Liệu)
Quản lý các thao tác liên quan đến nhiều Database khác nhau.

*   **Usecase 1 - Xóa tài khoản (Account Deletion):**
    - Bước 1: **Auth Service** đánh dấu account vô hiệu hóa.
    - Bước 2: **User Service** xóa thông tin profile và danh sách bạn bè.
    - Bước 3: **Chat Service** xóa toàn bộ tin nhắn.
    - *Logic Saga:* Nếu Bước 3 lỗi (server chat đầy), hệ thống sẽ chủ động "Rollback" Bước 2 và 1, báo cho người dùng: *"Xóa thất bại, vui lòng thử lại sau"*. Dữ liệu không bị "nửa xóa nửa còn".
*   **Usecase 2 - Duyệt lời mời kết bạn (Accept Friend Request):** Cần cập nhật DB tại **User Service** đồng thời xóa thông báo chờ tại **Notification Service**.

---

## 5. Observability (Giám sát & Tracking)
Biết được chuyện gì đang xảy ra trong "mê cung" services.

*   **Usecase 1 - Tracing tin nhắn lạc trôi:** User báo "Tôi gửi ảnh nhưng bạn tôi không thấy". Chúng ta dùng **Distributed Tracing (Jaeger)** để xem: *"Request đi tới Gateway (OK) -> Chat Service (OK) -> RabbitMQ (OK) -> Nhưng bị đứng ở Media Worker do file quá lớn"*.
*   **Usecase 2 - Monitoring độ trễ WebSocket:** Theo dõi xem có bao nhiêu kết nối "sống" cùng lúc và Chat Service có đang bị ngốn RAM quá mức hay không thông qua biểu đồ **Grafana**.

---

---

## 6. Các Usecase Nâng Cao (Advanced Professional Patterns)

Để một hệ thống đạt chuẩn "Production-grade" như của Meta, chúng ta cần giải quyết những bài toán hóc búa sau:

### ✅ Outbox Pattern (Đảm bảo sự nhất quán tuyệt đối giữa DB và Broker)
*   **Vấn đề:** Bạn lưu tin nhắn vào Database thành công, nhưng ngay sau đó RabbitMQ bị sập nên không bắn được tin nhắn tới người nhận. Kết quả: Tin nhắn có trong lịch sử nhưng người kia không bao giờ nhận được thông báo.
*   **Giải pháp:** Thay vì gọi RabbitMQ trực tiếp, chúng ta lưu sự kiện "Cần gửi thông báo" vào một bảng phụ (Outbox Table) ở **cùng Database** với tin nhắn trong một Transaction. Một "Relay worker" sẽ đọc bảng này và gửi vào RabbitMQ. Nếu RabbitMQ sập, worker vẫn còn đó để gửi lại sau.

### ✅ WebSocket Sticky Sessions & Redis Pub/Sub (Cân bằng tải cho Chat)
*   **Vấn đề:** Bạn có 2 máy chủ Chat (Instance 1 và Instance 2). User A kết nối tới Instance 1, User B kết nối tới Instance 2. Khi B gửi tin cho A, Instance 2 làm sao tìm thấy A để đẩy tin nhắn?
*   **Giải pháp:** Dùng **Redis Pub/Sub**. Tất cả các máy chủ Chat đều "lắng nghe" trên các kênh mang tên User ID. Instance 2 sẽ bắn tin nhắn lên Redis, Instance 1 nhận được từ Redis và đẩy qua WebSocket tới User A.

### ✅ Rate Limiting & Throttling (Chống Spam & DDoS)
*   **Vấn đề:** Một User xấu dùng bot gửi 10.000 tin nhắn/giây làm tràn ngập hệ thống.
*   **Giải pháp:** Triển khai **Rate Limiting** tại **API Gateway** dùng Redis (Token Bucket algorithm). Nếu quá hạn mức (ví dụ > 60 tin nhắn/phút), Gateway sẽ từ chối yêu cầu ngay lập tức để bảo vệ các service bên trong.

### ✅ Dead Letter Queues - DLQ (Xử lý tin nhắn lỗi trong RabbitMQ)
*   **Vấn đề:** Một tin nhắn chứa ký tự đặc biệt làm Notification Service bị crash mỗi khi cố xử lý nó. Tin nhắn này cứ bị đẩy đi đẩy lại làm nghẽn hàng đợi (Poison Message).
*   **Giải pháp:** Sau 3 lần thử lại thất bại, hệ thống tự động chuyển tin nhắn đó vào một hàng đợi riêng gọi là **DLQ (Hàng đợi thư rác)** để lập trình viên kiểm tra thủ công, tránh làm treo toàn bộ luồng thông báo của người khác.

### ✅ Exponential Backoff (Cơ chế thử lại thông minh)
*   **Vấn đề:** Chat Service gọi sang User Service gặp lỗi mạng tạm thời trong 1 giây. Nếu Chat Service thử lại liên tục 100 lần trong 1 giây đó, nó sẽ làm User Service càng nhanh sập hơn (Retry Storm).
*   **Giải pháp:** Áp dụng **Thử lại lũy thừa**. Lần 1 thử sau 100ms, lần 2 sau 200ms, lần 3 sau 400ms... Điều này giúp User Service có thời gian để "hồi sức".

---

## 🧙‍♂️ Nhận xét cuối cùng của Senior Architect

Việc bạn nhận ra cần nhiều usecase hơn cho thấy bạn đã bắt đầu có tư duy **"Xây dựng để chịu lỗi" (Design for Failure)**. Trong Microservices, chúng ta không bao giờ hỏi: *"Làm sao để hệ thống không lỗi?"*, mà chúng ta hỏi: *"Khi lỗi xảy ra (và chắc chắn nó sẽ xảy ra), làm sao để hệ thống vẫn đứng vững và tự phục hồi?"*.

**Tất cả các mô hình nâng cao này sẽ được tôi cài cắm dưới dạng "Option" trong dự án Messenger Prototype v2.0 của chúng ta.** 

Bạn đã thấy "thấm" những kỹ thuật này chưa? Nếu rồi, hãy để tôi bắt đầu thực hiện bản code show-hand cuối cùng này nhé! 🚀🏗️💻
