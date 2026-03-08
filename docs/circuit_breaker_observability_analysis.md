# 🛡️ Phân Tích Circuit Breaker & Observability: Hệ Thống Giám Sát Và Tự Vệ

Chào bạn! Làm sao một hệ thống với 10 Microservices lại có thể chạy mượt mà mà không bị sập nguồn khi một service con bị nghẽn? Và làm sao để biết chính xác lỗi nào đang xảy ra ở service nào? **Circuit Breaker** và **Observability** chính là "Hệ thần kinh" và "Cầu chì" của chúng ta.

---

## 🏗️ 1. Circuit Breaker (Cầu Chì Tự Ngắt)
- **Usecase:** Khi **Notification Service** (Firebase/APNs) bị chậm, dẫn tới Chat Service bị treo khi đợi nó phản hồi.
- **Thử thách:** Chat Service phải đợi (Timeout). 1000 người gửi tin nhắn là 1000 kết nối bị treo. Toàn bộ Worker của Chat Service bị chiếm dụng. **Kết quả:** Chat sập luôn dù nó không có lỗi!
- **Giải pháp:** Chúng ta dùng thư viện **Circuit Breaker** (như `Resilience4j` hoặc `pybreaker`).
- **Cơ chế:** Nếu gọi sang Notification Service lỗi quá 5 lần trong 10 giây, Circuit Breaker sẽ chuyển sang trạng thái **OPEN** (Mở/Ngắt điện).
- **Hành động (Fallback):** Mọi yêu cầu tiếp theo sẽ không thèm gọi Notification nữa mà trả về ngay: *"Tin nhắn đã gửi, thông báo có thể đến muộn"*.
- **Kết quả:** Chat Service vẫn sống khỏe mạnh, User vẫn chat được bình thường, chỉ mất đi tính năng phụ là thông báo đẩy.

## 📈 2. Metrics & Monitoring (Giám Sát Chỉ Số)
- **Usecase:** Chúng ta muốn biết hệ thống hiện đang phục vụ bao nhiêu tin nhắn mỗi giây (TPS).
- **Cơ chế:** Mỗi service thu thập các chỉ số (Metrics): Số request, thời gian xử lý trung bình, tỉ lệ lỗi 5xx.
- **Dùng gì?** **Prometheus** nhặt các chỉ số này và **Grafana** vẽ đồ thị.
- **Lợi ích:** Kỹ sư sẽ nhận được cảnh báo (Alert) ngay khi hệ thống có dấu hiệu "hụt hơi" trước khi nó sập thật.

## 🕵️ 3. Distributed Tracing (Theo Dõi Hành Trình Request)
- **Usecase:** Một tin nhắn gửi đi bị mất hút. Làm sao tìm được nó kẹt ở đâu?
- **Thử thách:** Request đi qua: Gateway -> Chat -> User -> RabbitMQ -> Notification. Tìm log ở đâu bây giờ?
- **Giải pháp:** Sử dụng **Jaeger** hoặc **Skywalking**.
- **Cơ chế:** Gắn một cái thẻ `trace_id` duy nhất vào ngay từ Gateway. Tất cả các service sau đó đều ghi log kèm cái thẻ này.
- **Kết quả:** Bạn chỉ việc gõ `trace_id` vào Jaeger, nó sẽ vẽ ra một bản đồ thời gian: Chat mất 2ms, User mất 5ms, RabbitMQ mất 10s (À! Đây rồi! Kẹt ở Broker).

## 🪵 4. Centralized Logging (Gom Log Tập Trung)
- **Usecase:** Chúng ta không thể SSH vào 10 server để đọc file `.log`.
- **Dùng gì?** **ELK Stack** (Elasticsearch, Logstash, Kibana) hoặc **Loki**.
- **Cơ chế:** Toàn bộ log của 10 service được "hút" về một kho dữ liệu trung tâm.
- **Kết quả:** Bạn chỉ cần dùng Kibana để tìm kiếm lỗi `Exception` trên toàn hệ thống trong 1 nốt nhạc.

## 5. 🔄 Exponential Backoff (Thử Lại Thông Minh)
- **Usecase:** Thử lại khi gRPC bị lỗi mạng tạm thời.
- **Cơ chế:** Không thử lại 100 lần/giây (làm sập server đích). Chúng ta thử lại sau 1s, rồi 2s, rồi 4s, rồi 8s...
- **Lợi ích:** Cho server đích thời gian để "thở" và tự phục hồi.

---

### 🧙‍♂️ Ghi chú của Senior Architect:

Tại Messenger, chúng ta sẽ bắt đầu bằng việc tích hợp **Circuit Breaker** trực tiếp vào mã nguồn và gom log qua Docker. Tuy nhiên, kiến trúc của chúng ta sẽ hoàn toàn Cloud-Native, sẵn sàng để cài đặt thêm cụm Jaeger/Grafana bất cứ lúc nào để theo dõi dòng máu dữ liệu đang chảy trong hệ thống.

**Circuit Breaker & Observability giúp hệ thống của bạn luôn "Sống sót" và "Minh bạch"!** 🚀🏗️💻
