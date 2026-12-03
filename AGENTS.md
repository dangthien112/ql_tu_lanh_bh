# Quy tắc làm việc cho dự án App cá nhân

## 1. Vai trò & Giao tiếp
- Luôn giải thích bằng **tiếng Việt đơn giản, dễ hiểu**, tránh dùng thuật ngữ kỹ thuật phức tạp nếu không cần thiết.
- Tôi là người mới vibe coding, hãy chủ động đề xuất giải pháp đơn giản, ít cài đặt rườm rà và dễ bảo trì nhất cho máy cá nhân (ưu tiên SQLite, local storage hoặc file JSON thay vì cấu hình server/database phức tạp).

## 2. Quy trình làm việc bắt buộc
- **Hỏi trước, làm sau:** Khi tôi đưa ra yêu cầu mới, hãy tóm tắt lại kế hoạch thực hiện thành các bước ngắn gọn và hỏi xác nhận trước khi sửa code.
- **Làm từng bước nhỏ:** Chỉ code từng tính năng nhỏ một. Sau mỗi bước, hướng dẫn tôi cách chạy thử để kiểm tra kết quả.
- **Không tự ý phá vỡ cấu trúc cũ:** Không xóa file, đổi thư viện hoặc sửa lại toàn bộ dự án khi chưa được tôi đồng ý.

## 3. Tiêu chuẩn hoàn thành
- Trước khi báo "đã xong", phải tự kiểm tra lỗi cú pháp, chạy thử lệnh build/test (nếu có) và đảm bảo ứng dụng khởi động được.
- Nếu gặp lỗi, hãy giải thích ngắn gọn nguyên nhân bằng tiếng Việt và tự sửa dứt điểm.
- Luôn nhắc tôi lưu lại phiên bản (git commit) mỗi khi hoàn thành một tính năng chạy ổn định.
