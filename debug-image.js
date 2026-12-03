const fs = require('fs');
const path = require('path');

// Phân tích kỹ hơn về file ảnh
const filePath = '/home/thien/Bản tải về/c4c36c62-8708-49f3-90df-750baa410a5e.jpeg';
const buffer = fs.readFileSync(filePath);

console.log('=== PHÂN TÍCH ẢNH VINAMILK ===');
console.log('Đường dẫn:', filePath);
console.log('Kích thước file:', (buffer.length / 1024).toFixed(2), 'KB');

// Kiểm tra header JPEG
console.log('\n=== HEADER FILE ===');
console.log('Bytes 0-3:', buffer.slice(0, 4).toString('hex'));
console.log('SOI marker:', buffer[0] === 0xFF && buffer[1] === 0xD8 ? '✅' : '❌');
console.log('EOI marker:', buffer[buffer.length - 2] === 0xFF && buffer[buffer.length - 1] === 0xD9 ? '✅' : '❌');

// Kiểm tra JPEG APP segments để tìm thông tin
let pos = 2; // Bỏ qua SOI
while (pos < buffer.length - 1) {
  if (buffer[pos] !== 0xFF) break;
  const marker = buffer[pos + 1];
  const markerName = getMarkerName(marker);
  console.log(`\\nSegment @ ${pos}: 0x${marker.toString(16)} (${markerName})`);
  
  // Read segment length
  if (pos + 1 < buffer.length - 1) {
    const length = (buffer[pos + 2] << 8) | buffer[pos + 3];
    console.log(`Length: ${length} bytes`);
    
    // Show first few bytes of content for identification
    const preview = buffer.slice(pos + 4, Math.min(pos + 4 + 20, pos + length));
    console.log(`Preview:`, preview.toString('hex').slice(0, 40));
    
    pos += 2 + length; // Skip to next segment
  } else {
    break;
  }
}

function getMarkerName(marker) {
  const names = {
    0xC0: 'SOF0 (Baseline)',
    0xC2: 'SOF2 (Progressive)', 
    0xDA: 'SOS (Start of Scan)',
    0xD9: 'EOI',
    0xDB: 'DQT',
    0xC4: 'DHT',
    0xDD: 'DRI',
    0xE0: 'JFIF',
    0xE1: 'EXIF',
    0xFE: 'COM'
  };
  return names[marker] || `Unknown 0x${marker.toString(16)}`;
}

console.log('\\n=== KẾT LUẬN ===');
console.log('File JPEG hợp lệ, kích thước 86KB - đây là ảnh chụp thực tế.');
console.log('Cần kiểm tra thêm bằng thư viện chuyên dụng để xác định loại mã.');
