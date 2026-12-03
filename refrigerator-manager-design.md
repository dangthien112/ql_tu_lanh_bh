# Thiết kế: App quản lý tủ lạnh tại các điểm trường học

## Giới thiệu
Web App quản lý tủ lạnh tại các điểm trường học, chạy trên Windows và truy cập từ điện thoại qua LAN. Toàn bộ ảnh lưu trong thư mục `uploads/<tên-trường>/`.

## Dữ liệu chính
- **Tủ lạnh**: mã QR, loại, ngày cấp, ảnh tủ (nhiều ảnh), ảnh mã QR, ghi chú, điểm trường, lịch sử luân chuyển
- **Điểm trường**: tên, ghi chú, ngày cấp
- **Lịch sử luân chuyển**: từ vị trí → đến vị trí, ngày, ghi chú
- **Cài đặt**: trường hiển thị, khóa chỉnh sửa

## Lưu trữ ảnh
```
uploads/
├── Truong_Mam_Non_A/
│   ├── QR_001_anh-tu.jpg
│   ├── QR_001_ma-qr.jpg
│   ├── QR_002_anh-tu.jpg
│   ├── QR_002_anh-tu_1.jpg       (nếu tủ có nhiều ảnh)
│   └── ...
├── Thpt_B/
│   └── ...
└── ...
```
- Tên thư mục: tên điểm trường, viết hoa ký tự đầu, bỏ dấu, thay khoảng trắng bằng `_`
- Quy tắc đổi tên khi: di chuyển tủ sang trường khác, đổi mã QR, thêm ảnh mới cho tủ đã có ảnh

## Tối ưu ảnh
- Resize chiều rộng tối đa 1200px
- Nén JPEG/WebP chất lượng 80%
- Dùng thư viện sharp (Node.js) để xử lý trước khi lưu

## Lưu trữ ảnh mặc định cho tủ chưa giao trường
- Khi thêm tủ mới chưa chọn điểm trường → tự động lưu vào `uploads/Kho_Tong/`
- Khi gán/t di chuyển tủ sang trường khác → di chuyển file ảnh sang thư mục trường tương ứng

## Tính năng sao lưu
- **Xuất Excel** (.xlsx): bảng tủ lạnh, bảng điểm trường
- **Nhập Excel** (.xlsx): import dữ liệu nhanh
- **Sao lưu toàn bộ** (.zip): nén DB sqlite + thư mục uploads/ thành 1 file zip duy nhất
- **Khôi phục** (.zip): giải nén, thay thế DB và ảnh
- Khi xoá tủ: hỏi xác nhận "Có xoá luôn file ảnh không?"

## Cấu trúc dự án
```
refrigerator-manager/
├── package.json
├── server/
│   ├── index.js           # Express entry point
│   ├── db.js              # Khởi tạo SQLite schema
│   ├── routes/
│   │   ├── fridges.js
│   │   ├── schools.js
│   │   ├── stats.js
│   │   ├── settings.js
│   │   ├── backup.js      # Excel + ZIP backup/restore
│   │   └── uploads.js     # Upload ảnh (resize + sharp)
│   └── utils/
│       └── imageHelper.js # Xử lý ảnh (resize/nén/sao lưu)
├── client/                # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   └── components/
│   └── vite.config.js
├── data/                  # fridge.db
└── uploads/               # Ảnh runtime (không commit git)
    └── .gitkeep
```

## Công nghệ & Tương thích Windows
- Backend: Node.js + Express + multer + archiver + xlsx
- SQLite: `sqlite3` (npm prebuilt binary, không cần biên dịch trên Windows)
- Ảnh: `jimp` thay cho `sharp` — không cần C++ build tools, hoạt động mượt trên cả Windows và Linux
- Frontend: React + Vite + recharts + jsqr + axios + react-router-dom
- Build: concurrently (chạy cùng lúc backend + frontend)
- **File khởi động**: `start.bat` ở thư mục gốc — nhấp đúp là chạy, đồng thời in địa chỉ IP LAN ra màn hình console để truy cập từ điện thoại

## Các giai đoạn triển khai
1. **Giai đoạn 1**: Khởi tạo dự án & database schema + upload ảnh cơ bản + file start.bat
2. **Giai đoạn 2**: Tab "Danh sách tủ" + ImageDropZone + đọc QR từ ảnh
3. **Giai đoạn 3**: Tab "Danh sách điểm trường"
4. **Giai đoạn 4**: Tab "Thống kê" + tìm kiếm/lọc
5. **Giai đoạn 5**: Tab "Cài đặt" + sao lưu/khôi phục + xuất/nhập Excel
6. **Giai đoạn 6**: Kiểm thử end-to-end + README
7. **Giai đoạn 7** (tuỳ chọn): Báo cáo PDF, gán nhiều ảnh linh hoạt hơn, quét camera trực tiếp
