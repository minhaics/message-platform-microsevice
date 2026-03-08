# 🔐 Giải Mã Auth Service: "Trạm Kiểm Soát" Của Hệ Thống

Chào bạn! Đây là câu hỏi kinh điển khi bước từ Django (Monolith) sang Microservices. Trong Django, Auth nằm ngay trong app. Trong Microservices, **Auth Service là một "Dịch vụ dùng chung"**.

Tôi sẽ bóc tách hai nhiệm vụ chính của nó: **Tạo ra (Issuing)** và **Xác thực (Verification)**.

---

## 1. Nhiệm vụ 1: Tạo ra Token (Issuing - Đăng nhập)

Khi người dùng nhấn nút "Đăng nhập" ở React Frontend:
1.  **React** gửi Username/Password tới **Auth Service**.
2.  **Auth Service** kiểm tra trong DB: "Ông này có tồn tại không? Mật khẩu đúng không?".
3.  Nếu đúng, **Auth Service** ký một cái thẻ tên là **JWT (JSON Web Token)**.
    - *Cái thẻ này chứa gì?* Nó chứa `user_id`, `email`, và quan trọng nhất là **Chữ ký điện tử** mà chỉ Auth Service mới có bí mật để tạo ra.
4.  Auth Service đưa cái thẻ (Token) này cho User.

---

## 2. Nhiệm vụ 2: Xác thực (Verification - Khi dùng App)

Bây giờ User muốn gửi tin nhắn. Họ gọi tới **Chat Service**. Chat Service làm sao biết cái thẻ User đang cầm là thật hay giả?

Chúng ta có 2 cách thiết kế (Flow):

### 🚩 Cách 1: Xác thực Tập trung (Centralized) - Dành cho người mới
1. **User** gửi Chat + **Token** tới **Chat Service**.
2. **Chat Service** không tự kiểm tra. Nó "gọi điện" sang **Auth Service**: *"Này ông Auth, cái thẻ này có đúng ông ký không? User ID là mấy?"*.
3. **Auth Service** trả lời: *"Đúng rồi, của User 123 đó"*.
4. **Chat Service** mới tiến hành lưu tin nhắn.
- **Ưu điểm:** Dễ hiểu, tập trung.
- **Nhược điểm:** Mọi request đều phải gọi sang Auth, làm Auth bị quá tải.

### 🚩 Cách 2: Xác thực Phân tán (Distributed) - Cách "Pro" mà tôi sẽ build
1. **Chat Service** giữ một cái "Khóa công khai" (Public Key).
2. Khi **User** gửi Token tới, Chat Service tự dùng cái Khóa này để kiểm tra chữ ký trên Token ngay tại chỗ mà **KHÔNG CẦN** gọi sang Auth Service.
- **Ưu điểm:** Cực nhanh, Chat Service tự quyết định được. Auth Service chỉ làm việc khi User Đăng nhập/Đăng xuất.

---

## 3. Vai trò của API Gateway (Nginx) trong Flow này

Trong dự án của chúng ta, luồng đi sẽ như thế này:

1. **User** -> **Nginx (API Gateway)**: "Tôi muốn vào /chat".
2. **Nginx** có thể làm "Người gác cổng" sơ bộ: Kiểm tra xem User có cầm thẻ (Token) không. Nếu không có, Nginx đuổi đi luôn, đỡ tốn công gọi vào Chat Service.
3. Nếu có thẻ, **Nginx** "dẫn đường" vào **Chat Service**.
4. **Chat Service** bóc thẻ ra lấy `user_id` và làm việc.

---

## 💡 Ví dụ "Thẻ ra vào tòa nhà" (Dễ hiểu nhất)

- **Auth Service:** Là phòng Bảo vệ ở sảnh. Nơi bạn xuất trình CCCD để họ cấp cho bạn một cái **Thẻ từ**.
- **Chat Service / User Service:** Là các tầng trong tòa nhà (Tầng 5 là Chat, Tầng 6 là Profile).
- **Quy trình:**
    - Bạn vào tầng 5 (Chat), bạn quẹt cái **Thẻ từ** vào máy đọc ở cửa.
    - Cái máy đọc ở tầng 5 (Chat Service) tự nhận diện được thẻ này do tòa nhà mình cấp (Verification). Nó không cần phải chạy xuống tận sảnh hỏi ông Bảo vệ mỗi lần bạn quẹt thẻ.

**=> Auth Service chỉ bận rộn nhất lúc bạn "Vào cổng" (Login). Sau đó, cái Thẻ (Token) sẽ đi theo bạn khắp hệ thống.**

Bạn thấy Flow này có hợp lý không? Nếu bạn đã thông suốt vai trò của "Ông bảo vệ" Auth Service, hãy để tôi bắt đầu **Code Show-hand** toàn bộ hệ thống này nhé! 🚀🏗️💻
