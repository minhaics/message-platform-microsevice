# 🧠 Phân Tích 5 Vai Trò "Chí Mạng" Của Redis Trong Hệ Thống Messenger

Chào bạn! Đây là bản tổng hợp cực kỳ chi tiết về sự hiện diện của **Redis** trong dự án của chúng ta. Trong Microservices, Redis không chỉ đơn thuần là bộ nhớ đệm (Cache), mà nó đóng vai trò là "Bộ não trung tâm" điều phối trạng thái của toàn bộ hệ thống.

---

## 1. 🟢 Quản Lý Trạng Thái Online (Presence Management)
- **Usecase:** Hiển thị "Chấm xanh" cho người dùng khi bạn bè họ online.
- **Tại sao dùng Redis?** Trạng thái online thay đổi liên tục (User mở/đóng app). Việc ghi vào PostgreSQL sẽ làm DB bị quá tải. 
- **Cơ chế:** Khi User kết nối WebSocket, Chat Service ghi vào Redis: `presence:user_id = "online"` với thời gian hết hạn (TTL) ngắn. User còn kết nối thì TTL còn được gia hạn.

## 2. ⚡ Định Tuyến Tin Nhắn Liên Server (Redis Pub/Sub)
- **Usecase:** Gửi tin nhắn giữa các máy chủ Chat khác nhau (Horizontal Scaling).
- **Tại sao dùng Redis?** User A kết nối Server 1, User B kết nối Server 2. Làm sao Server 1 gửi được tin cho B?
- **Cơ chế:** Server 1 bắn một message vào kênh `user_b_channel` trên Redis. Server 2 đang "sub" (đăng ký) kênh đó sẽ nhận được và đẩy ngay xuống điện thoại User B qua WebSocket.

## 3. 🔐 Đăng Xuất Toàn Bộ Thiết Bị (Token Revocation / Versioning)
- **Usecase:** Tính năng "Logout Everywhere".
- **Tại sao dùng Redis?** Để Gateway có thể kiểm tra xem Token có bị thu hồi hay không trong chưa đầy 0.1ms.
- **Cơ chế:** Lưu `token_version:user_id = 2`. Khi Gateway soi Token mang `version 1`, nó check Redis thấy version thực tế là `2` -> Chặn ngay lập tức.

## 4. 🛡️ Bộ Đệm Kiểm Tra Quyền (Authorization Caching)
- **Usecase:** Chặn tin nhắn từ người lạ hoặc người đã bị block.
- **Tại sao dùng Redis?** Để Chat Service không phải gọi gRPC sang User Service cho mỗi tin nhắn (Vấn đề ta đã thảo luận ở bài trước).
- **Cơ chế:** Lưu kết quả `friendship:A:B = true` vào Redis. Các tin nhắn sau chỉ việc nhìn vào đây để "cho qua".

## 5. 🚫 Chặn Tin Nhắn Rác (API Rate Limiting)
- **Usecase:** Chặn đứng các Bot gửi 1000 request/giây tại Gateway.
- **Tại sao dùng Redis?** Lưu trữ số lượng request trên mỗi giây của từng User một cách cực nhanh.
- **Cơ chế:** Dùng thuật toán **Token Bucket** trên Redis. Mỗi request trừ đi 1 token. Hết token thì Gateway trả về lỗi `429 Too Many Requests`.

---

### 🧙‍♂️ Ghi chú dành cho Senior:

Trong tài liệu [docs/technology_business_matrix.md](file:///Users/minhunix/Study/Learn_Microservice/docs/technology_business_matrix.md), tôi đã cài cắm Redis vào các mục 1, 2 và 3. Tuy nhiên, bảng phân tích trên đây là cái nhìn **Tập trung vào công nghệ** để bạn thấy được sức mạnh khủng khiếp của Redis khi được đặt đúng chỗ.

**Bạn đã thấy Redis là "Linh hồn" gắn kết các Microservices lại với nhau chưa?** 🚀🏗️💻
