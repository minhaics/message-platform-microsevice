# 🧠 Service Discovery: Code hay DevOps?

Đây là một câu hỏi cực kỳ hay và đánh trúng vào bản chất của Microservices. Câu trả lời ngắn gọn là: **Cả hai, nhưng trọng tâm đang dịch chuyển dần từ Code sang Infrastructure (DevOps).**

---

## 1. Góc nhìn từ Code (Developer)
Ngày xưa, để các service tìm thấy nhau, lập trình viên phải viết code để "tự khai báo".

-   **Client-side Discovery:** Bạn phải viết code trong Service A để nó tự hỏi một server (như Netflix Eureka hay Consul) rằng: *"Địa chỉ của Service B là gì?"*. Sau đó Code của bạn tự chọn 1 IP để gọi.
-   **Code cần hỗ trợ:**
    -   **Health Check:** Bạn phải viết một endpoint (ví dụ `/health`) để hệ thống biết service của bạn còn "sống" hay đã "chết".
    -   **Configuration:** Code phải đọc được các biến môi trường thay vì ghi cứng IP.

## 2. Góc nhìn từ Infrastructure (DevOps)
Ngày nay, với sự ra đời của **Docker** và **Kubernetes (K8s)**, lập trình viên "sướng" hơn rất nhiều.

-   **Server-side Discovery:** DevOps sẽ setup hệ thống sao cho Service A chỉ cần gọi tên định danh (ví dụ `http://chat-service`). Hệ thống hạ tầng bên dưới (K8s) sẽ tự động tìm IP và điều hướng tới đó.
-   **Trách nhiệm của DevOps:** 
    -   Cấu hình mạng (Network).
    -   Tự động cập nhật "danh bạ" (Service Registry).
    -   Cân bằng tải (Load Balancing).

---

## 3. Bản chất của vấn đề trong dự án này

Trong dự án Messenger mà tôi sắp build cho bạn:

1.  **Giai đoạn Code:** Tôi sẽ không viết code phức tạp để "tìm IP". Tôi sẽ dùng tên service (ví dụ `db_auth`, `rabbitmq`). Chúng ta sẽ code theo kiểu: *"Tôi muốn gửi tin nhắn tới `chat-service`"*.
2.  **Giai đoạn Docker Compose (DevOps giả lập):** Docker Compose đóng vai trò là "DevOps sơ khai". Nó tạo ra một mạng ảo và cho phép các service tìm nhau bằng **Tên**. Khi bạn gõ `host: messenger_redis` trong code, Docker sẽ tự động dịch nó thành IP của container Redis.

---

### 💡 Tóm lại cho bạn dễ hình dung:

-   **Giai đoạn Code:** Bạn viết code sao cho nó **linh hoạt**. Thay vì viết `127.0.0.1:5432`, bạn viết `os.getenv("DATABASE_HOST")`. Đó là việc bạn chuẩn bị "nguyên liệu" cho DevOps.
-   **Giai đoạn DevOps:** Họ lấy "nguyên liệu" đó (Code của bạn), ném vào một môi trường (K8s/Docker), và họ "bơm" cái địa chỉ thật vào cái biến `DATABASE_HOST` đó.

> [!TIP]
> **Tư duy Senior:** Code tốt trong Microservices là code **"Ngu ngơ về hạ tầng"**. Tức là code của bạn không cần biết nó đang chạy ở máy nào, IP bao nhiêu. Nó chỉ cần biết: *"Khi tôi cần gọi Auth, tôi gọi vào cái tên 'auth-service', còn tên đó nằm ở đâu thì là việc của ông DevOps"*.

Bạn đã thấy bớt "mơ hồ" hơn chưa? Nếu rồi, hãy để tôi bắt đầu **"Code show-hand"** dự án hoàn chỉnh nhé!
