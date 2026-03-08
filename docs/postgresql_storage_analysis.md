# 🏠 Phân Tích Vai Trò Của PostgreSQL & Object Storage: Hệ Thống Lưu Trữ Bền Vững

Chào bạn! Dữ liệu là tài sản quý giá nhất của một hệ thống Chat. Làm sao để lưu trữ hàng tỷ tin nhắn, hàng triệu tệp tin một cách an toàn và truy xuất cực nhanh? **PostgreSQL** và **Object Storage (MinIO)** chính là "Nhà kho" kiên cố của chúng ta.

---

## 🏛️ 1. Mô Hình "Database Per Service" (Cô lập dữ liệu)
- **Usecase:** Auth Service có DB riêng, Chat Service có DB riêng.
- **Tại sao dùng PostgreSQL?** Đây là Database quan hệ (RDBMS) mạnh mẽ và ổn định nhất thế giới. Nó hỗ trợ **Transaction ACID** (Atomicity, Consistency, Isolation, Durability) cực kỳ tốt cho các nghiệp vụ tiền tệ, danh tính và bạn bè.
- **Tính năng đặc biệt (JSONB):** Đối với các tin nhắn có cấu trúc linh hoạt (như Sticker, Giphy, Location), chúng ta lưu vào cột **JSONB** của Postgres để có thể truy vấn nhanh như MongoDB nhưng vẫn giữ được sự chặt chẽ của SQL.

## 📍 2. Định Vị Và Bản Đồ (PostGIS Integration)
- **Usecase:** Chia sẻ vị trí hiện tại (Share Location) cho bạn bè.
- **Tại sao dùng PostgreSQL + PostGIS?** PostGIS là một plugin mở rộng cho Postgres để xử lý dữ liệu không gian cực mạnh.
- **Cơ chế:** Lưu tọa độ GPS và truy vấn ngay lập tức: *"Các quán cafe gần vị trí này trong bán kính 1km"*.

## 📦 3. Object Storage (MinIO - Giả Lập S3)
- **Usecase:** Lưu trữ Ảnh gốc, Video, File đính kèm 50MB.
- **Tại sao dùng MinIO?** PostgreSQL không được thiết kế để lưu file lớn (Blob). MinIO được tối ưu để lưu các vật thể (Object) khổng lồ với độ tin cậy cao.
- **Lợi ích:** Có thể dễ dàng di chuyển lên **AWS S3** hoặc **Google Cloud Storage** sau này mà không cần sửa code (S3-Compatible).

## 🗂️ 4. Phân Loại Tệp Thông Minh (Smart Storage Categorization)
- **Usecase:** Zalo Cloud Style - Tự động nhận diện Ảnh, Video, Tài liệu.
- **Cơ chế:** Khi file được đẩy lên MinIO, Storage Service bóc tách **MIME type** (ví dụ: `image/png`) và lưu vào PostgreSQL. 
- **Kết quả:** User chỉ việc gõ "Dòng thời gian Media" là hệ thống lọc ngay được tất cả ảnh đã gửi trong 1 năm qua từ hàng triệu vật thể trong MinIO.

## 🛡️ 5. Backup & Recovery (Sao Lưu Và Phục Hồi)
- **Cơ chế:** Sử dụng **WAL (Write-Ahead Logging)** của Postgres để đảm bảo tin nhắn không bao giờ bị mất dù server sập đột ngột.
- **Tính năng:** Đưa dữ liệu cũ (Archive) lên MinIO để giải phóng dung lượng cho DB chính, giúp hệ thống luôn "nhẹ nhàng" và nhanh chóng.

---

### 🧙‍♂️ Ghi chú của Senior Architect:

Chúng ta sẽ sử dụng Docker Volume để gắn (mount) dữ liệu của Postgres và MinIO ra ổ đĩa máy chủ. Điều này đảm bảo rằng khi bạn tắt/bật Container, dữ liệu của bạn vẫn hoàn toàn nguyên vẹn.

**PostgreSQL & MinIO giúp hệ thống của bạn luôn "Vững như bàn thạch"!** 🚀🏗️💻
