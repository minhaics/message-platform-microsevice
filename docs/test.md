# 🧪 Thông tin Tài khoản Dùng thử (Test Accounts)

Chào bạn! Dưới đây là thông tin 2 tài khoản đã được tạo sẵn trong hệ thống để phục vụ quá trình nghiệm thu và kiểm thử các tính năng Microservices.

---

## 🔑 Danh sách Tài khoản

| Tài khoản | Username | Mật khẩu (Password) | Email |
| :--- | :--- | :--- | :--- |
| **User A** | `user_A` | `password123` | `user_a@example.com` |
| **User B** | `user_B` | `password123` | `user_b@example.com` |

---

## 🚀 Kịch bản Kiểm thử Nhanh (Quick Test Cases)

1.  **Đăng nhập song song:** Mở 2 cửa sổ trình duyệt (1 thường, 1 ẩn danh) để đăng nhập cả 2 account cùng lúc.
2.  **Kết nối bạn bè:** User A tìm kiếm `user_B` -> Nhấn Connect. Kiểm tra thông báo (Notification) nhận được ở User B.
3.  **Chat thời gian thực:** User A và User B cùng mở cửa sổ Chat. Gửi tin nhắn qua lại để verify WebSockets & Redis Pub/Sub.
4.  **Tải tệp tin:** Thử upload 1 file ảnh bất kỳ tại Dashboard và kiểm tra trạng thái lưu trữ trên MinIO.

---

> [!IMPORTANT]
> Toàn bộ mật khẩu đã được mã hóa bằng thuật toán **Argon2** an toàn tuyệt đối trong database `auth_db`.

**File này được lưu trữ tại `docs/test.md`. Chúc bạn kiểm thử thành công!** 🚀🏗️💻
