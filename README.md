# 🧊 App Quản lý Tủ lạnh Điểm trường học

Ứng dụng web quản lý tủ lạnh tại các điểm trường học, hỗ trợ cả máy tính Windows và truy cập từ điện thoại qua mạng LAN.

## 🚀 Hướng dẫn cài đặt & chạy

### Yêu cầu
- Node.js (v18 trở lên)
- npm

### Cài đặt thư viện lần đầu
```bash
npm install
```

### Khởi động ứng dụng

**Cách 1: Dùng file start.bat (Windows)**
- Click đúp vào `start.bat` trong thư mục dự án
- Server sẽ tự khởi động và hiện địa chỉ truy cập

**Cách 2: Chạy thủ công**
```bash
npm run dev
```

### Truy cập ứng dụng
Sau khi server chạy, bạn sẽ thấy thông tin:
```
==================================================
🚀 Server quản lý tủ lạnh đang chạy!
- Mở trên máy tính này: http://localhost:3001
- Truy cập từ điện thoại (LAN): http://192.168.x.x:3001
==================================================
```
- **Trên máy tính**: Mở trình duyệt và truy cập `http://localhost:3001`
- **Trên điện thoại**: Kết nối cùng WiFi, mở trình duyệt truy cập địa chỉ IP LAN

## 📁 Cấu trúc dự án

```
refrigerator-manager/
├── package.json               # Thư viện Node.js (backend + frontend)
├── client/                    # Giao diện React
│   ├── src/
│   │   ├── App.jsx           # Layout chính với 4 tab
│   │   ├── pages/            # Các trang con
│   │   └── components/       # Components (ImageDropZone)
│   └── dist/                 # Sản phẩm build (dùng để chạy server)
├── server/                    # Backend Node.js + Express
│   ├── index.js              # Entry point chính
│   ├── db.js                 # Kết nối SQLite
│   ├── routes/               # Các API endpoints
│   └── uploads/              # Ảnh lưu trữ runtime
├── data/fridge.db            # Database SQLite
└── start.bat                 # File khởi động nhanh (Windows)
```

## 💾 Sao lưu & Khôi phục dữ liệu

### Xuất Excel
Vào **Cài đặt** → **Xuất báo cáo Excel** để tải file `.xlsx` chứa danh sách tủ lạnh và điểm trường.

### Sao lưu toàn bộ (Dữ liệu + Ảnh)
Vào **Cài đặt** → **Tải xuống File Sao Lưu (.zip)**
→ File zip chứa database SQLite và toàn bộ ảnh trong thư mục `uploads/`.

### Khôi phục từ file backup
Vào **Cài đặt** → Chọn file `.zip` đã tải về → Nhấn **Khôi phục**.
⚠️ Lưu ý: Thao tác này ghi đè toàn bộ dữ liệu hiện tại.

## 🔒 Tính năng khóa chỉnh sửa
Mở **Cài đặt** → Bấm nút **Đang MỞ / Đang KHÓA** để bật/tắt quyền chỉnh sửa.
Khi khóa, nhân viên vẫn xem được danh sách nhưng không thể thêm/sửa/xóa tủ lạnh hay điểm trường.

## 📱 Cách nhập liệu trên điện thoại
1. Kết nối điện thoại với WiFi cùng mạng LAN với máy chủ.
2. Lấy địa chỉ IP (hiển thị trong cửa sổ console khi khởi động).
3. Mở trình duyệt trên điện thoại, truy cập `http://[IP_cua_may]:3001`
4. Sử dụng camera/chọn ảnh trên điện thoại để:
   - Quay mã QR → tự động đọc mã QR
   - Chụp ảnh tủ lạnh → upload lên hệ thống

## 🗂️ Quy tắc lưu trữ ảnh
- Ảnh được lưu trong thư mục `server/uploads/<tên_trường>/`
- Ví dụ: `uploads/Truong_Mam_Non_A/QR_001_anh-tu.jpg`, `uploads/Kho_Tong/QR_002_ma-qr.jpg`
- Khi di chuyển tủ giữa các trường hoặc đổi mã QR, app tự động đổi tên và di chuyển file ảnh sang thư mục mới.
