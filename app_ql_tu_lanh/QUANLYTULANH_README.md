# 🧊 App Quản lý Tủ lạnh Điểm trường học - Hướng dẫn cài đặt & Sử dụng

## Giới thiệu
Ứng dụng web quản lý tủ lạnh tại các điểm trường học, hỗ trợ cả máy tính Windows và truy cập từ điện thoại qua mạng LAN.

## 🚀 Hướng dẫn khởi động ứng dụng

### Cách 1: Sử dụng file start.sh (Linux) hoặc start.bat (Windows)
1. Mở terminal
2. Di chuyển đến thư mục dự án:
   ```bash
   cd /home/thien/coding/app_ql_tu_lanh/refrigerator-manager
   ```
3. Chạy lệnh:
   - **Trên Linux**: `chmod +x start.sh && ./start.sh`
   - **Trên Windows**: Click đúp vào `start.bat`

### Cách 2: Chạy thủ công
```bash
cd /home/thien/coding/app_ql_tu_lanh/refrigerator-manager
npm install
npm run dev
```

### Truy cập ứng dụng
Sau khi chạy xong, bạn sẽ thấy thông tin:
```
==================================================
🚀 Server quản lý tủ lạnh đang chạy!
- Mở trên máy tính này: http://localhost:3001
- Truy cập từ điện thoại (LAN): http://192.168.x.x:3001
==================================================
```
- **Trên máy tính**: Mở trình duyệt truy cập `http://localhost:3001`
- **Trên điện thoại**: Kết nối cùng WiFi, mở trình duyệt truy cập địa chỉ IP LAN

## 📁 Cấu trúc thư mục
```
app_ql_tu_lanh/refrigerator-manager/
├── package.json              # Cấu hình Node.js backend
├── client/                   # Frontend React
│   ├── src/
│   │   ├── components/       # ImageDropZone, QR Reader...
│   │   └── pages/            # Fridges, Schools, Stats, Settings
│   └── dist/                 # Sản phẩm build
├── server/
│   ├── routes/               # Các API endpoints
│   └── utils/                # Xử lý ảnh
├── uploads/                  # Lưu trữ ảnh tủ lạnh
│   └── .gitkeep
├── data/fridge.db            # Database SQLite
└── start.sh / start.bat      # File khởi động
```

## 🔑 Tính năng chính

### 1. Tab "Danh sách tủ"
- Thêm/sửa/xóa thông tin tủ lạnh
- Kéo thả ảnh để tự động đọc mã QR
- Xem lịch sử luân chuyển
- Tìm kiếm/lọc theo mã QR, loại tủ, điểm trường

### 2. Tab "Điểm trường"
- Quản lý danh sách các điểm trường
- Tự động đếm số lượng tủ mỗi loại

### 3. Tab "Thống kê"
- Tổng số tủ, số tủ theo loại
- Phân bố tủ theo điểm trường

### 4. Tab "Cài đặt"
- Khóa/mở khóa chỉnh sửa
- Xuất Excel báo cáo
- Sao lưu/khôi phục toàn bộ dữ liệu (ZIP)

## 📸 Quy tắc lưu trữ ảnh
- Ảnh được lưu trong `uploads/<tên_trường>/`
- Tên file: `<QR>_anh-tu.jpg`, `<QR>_ma-qr.jpg`
- Khi di chuyển tủ sang trường khác, ảnh tự động được chuyển sang đúng thư mục

## ⚠️ Lưu ý quan trọng
- Đảm bảo máy chủ và điện thoại cùng kết nối một mạng LAN
- Tắt chế độ chặn popup khi sử dụng trình duyệt điện thoại
