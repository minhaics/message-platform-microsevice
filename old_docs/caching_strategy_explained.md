# ⚡ Tối Ưu Hiệu Năng: Kiểm Tra Bạn Bè (gRPC + Redis Caching)

Chào bạn! Đây là một câu hỏi cực kỳ thực tế. Nếu cứ mỗi tin nhắn lại phải thực hiện một cuộc gọi mạng (Network call) sang User Service, hệ thống sẽ rất lãng phí tài nguyên và dễ bị nghẽn (Bottleneck).

Với tư cách là **Senior Architect**, tôi sẽ chỉ cho bạn cách các dự án thực tế "lách" qua khe cửa hẹp này bằng **Chiến lược Caching**.

---

## 1. Vấn đề: Cứ mỗi tin nhắn lại gọi gRPC?

*   **Vấn đề:** Bạn nhắn một câu "Hi", hệ thống gọi gRPC để kiểm tra bạn bè (mất 5ms). Bạn nhắn tiếp "Khỏe không?", hệ thống lại gọi gRPC (mất thêm 5ms). 
*   **Hậu quả:** User Service bị "đập phá" liên tục bởi hàng triệu yêu cầu kiểm tra lặp đi lặp lại một thứ dữ liệu ít thay đổi (Quan hệ bạn bè).

---

## 2. Giải pháp: "Hỏi một lần, Nhớ một lúc" (Caching Strategy)

Trong dự án Messenger của chúng ta, luồng xử lý sẽ thông minh hơn như sau:

### 🚩 Bước 1: Tin nhắn đầu tiên (Cache Miss)
1. **Chat Service** nhận tin nhắn từ A gửi cho B.
2. **Chat Service** hỏi **Redis (Cache)** của riêng nó: *"A và B có phải bạn bè không?"*.
3. **Redis** trả lời: *"Tôi không biết (Miss)"*.
4. **Chat Service** mới gọi **User Service (gRPC)**: *"Ê ông User, A và B có phải bạn không?"*.
5. **User Service** trả lời: *"Đúng rồi (Yes)"*.
6. **Chat Service** lưu ngay vào **Redis**: `friendship:A:B = true` (với thời gian hết hạn - TTL, ví dụ 10 phút).

### 🚩 Bước 2: Các tin nhắn tiếp theo (Cache Hit)
1. **Chat Service** nhận tin "Khỏe không?".
2. **Chat Service** hỏi **Redis**: *"A và B có phải bạn không?"*.
3. **Redis** trả lời: *"Đúng rồi! (Hit)"*.
4. **Hành động:** Hệ thống cho phép gửi tin ngay lập tức (Mất chưa tới 0.1ms). **KHÔNG CÀN gọi gRPC nữa.**

---

## 3. Bài toán hóc búa: "Nếu họ hủy kết bạn thì sao?" (Cache Invalidation)

Đây là lúc Microservices thể hiện sự bá đạo. Nếu A hủy kết bạn với B lúc 10:01, mà Cache của Chat Service vẫn lưu là "Bạn bè" đến tận 10:10 thì sao?

**Giải pháp (Event-Driven Invalidation):**
1. **User Service:** Khi ghi nhận A hủy kết bạn với B.
2. **User Service:** Bắn một sự kiện (Event) vào **RabbitMQ**: *"Cặp A-B đã nghỉ chơi"*.
3. **Chat Service:** Lắng nghe Event này và ngay lập tức **Xóa bỏ (Clear)** cái key `friendship:A:B` trong Redis của nó.
4. **Kết quả:** Lần gửi tin tiếp theo của A, Chat Service sẽ thấy Cache trống, nó gọi lại User Service và biết được họ đã không còn là bạn.

---

## 💡 Tổng kết cho bạn:

Trong dự án này, chúng ta không dùng gRPC một cách "ngây thơ". Chúng ta kết hợp:
1.  **gRPC:** Để lấy dữ liệu chính xác khi cần (Ground Truth).
2.  **Redis:** Để truy xuất cực nhanh cho các lần tiếp theo.
3.  **RabbitMQ:** Để đồng bộ hóa dữ liệu khi có thay đổi (Real-time update).

**Bạn thấy sự phối hợp giữa gRPC (Hỏi) + Redis (Nhớ) + RabbitMQ (Cập nhật) có tạo nên một hệ thống "Siêu tốc độ" chưa?** 🚀🏗️💻
