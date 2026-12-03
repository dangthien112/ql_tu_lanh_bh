const fs = require('fs');
const path = require('path');

// Đọc thông tin file ảnh
const filePath = '/home/thien/Bản tải về/c4c36c62-8708-49f3-90df-750baa410a5e.jpeg';
const buffer = fs.readFileSync(filePath);

console.log('Thông tin file:');
console.log('Đường dẫn:', filePath);
console.log('Kích thước file:', (buffer.length / 1024).toFixed(2), 'KB');
console.log('MIME type (detected via file-extension): image/jpeg');
console.log('');

// Kiểm tra cấu trúc file (b_start của JPEG)
if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[buffer.length - 2] === 0xFF && buffer[buffer.length - 1] === 0xD9) {
  console.log('✅ Đây là file JPEG hợp lệ');
} else {
  console.log('❌ Không phải file JPEG hợp lệ');
}

// Đếm số lượng bytes
console.log('');
console.log('Tổng bytes:', buffer.length);
console.log('');

// In vài bytes đầu để debug
console.log('16 bytes đầu tiên (Hex):',
  Array.from(buffer.slice(0, 16))
    .map(b => b.toString(16).padStart(2, '0'))
    .join(' ')
);