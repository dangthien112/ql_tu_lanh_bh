const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../uploads/test-sample.jpg');

// Test path if that doesn't exist
if (!fs.existsSync(filePath)) {
  console.log('File không tồn tại tại', filePath);
}

// Kiểm tra file
if (!fs.existsSync(filePath)) {
  console.log('File không tồn tại');
  process.exit(1);
}

const buffer = fs.readFileSync(filePath);
console.log('Kích thước file:', (buffer.length / 1024).toFixed(2), 'KB');

// In header JPEG để xác minh
if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
  console.log('✅ JPEG hợp lệ');
} else {
  console.log('❌ Không phải JPEG');
}

// Test gọi API decode-qr
const http = require('http');
const { Readable } = require('stream');

const boundary = '----WebKitFormBoundary' + Math.random().toString(36).slice(2);
const CRLF = '\r\n';

// Build multipart/form-data body
let body = '';
body += `--${boundary}${CRLF}`;
body += `Content-Disposition: form-data; name="image"; filename="${path.basename(filePath)}"${CRLF}`;
body += `Content-Type: image/jpeg${CRLF}${CRLF}`;

const bodyBuffer = Buffer.concat([
  Buffer.from(body, 'binary'),
  buffer,
  Buffer.from(CRLF + `--${boundary}--${CRLF}`, 'binary')
]);

console.log('Tổng kích thước multipart:', (bodyBuffer.length / 1024).toFixed(2), 'KB');

console.log('Gửi request tới server...');
const req = http.request({
  hostname: 'localhost',
  port: 3001,
  path: '/api/decode-qr',
  method: 'POST',
  headers: {
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Content-Length': bodyBuffer.length
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    try {
      const result = JSON.parse(data);
      console.log('Kết quả:', JSON.stringify(result, null, 2));
      if (result.success && result.qrCode) {
        console.log('\n✅ TEST THÀNH CÔNG: Mã QR đã đọc được:', result.qrCode);
      } else {
        console.log('\n❌ TEST THẤT BẠI: Không đọc được mã QR');
      }
    } catch (e) {
      console.log('Raw response:', data);
    }
  });
});

req.on('error', (e) => {
  console.log('Error:', e.message);
});

req.write(bodyBuffer);
req.end();
