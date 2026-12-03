const { Jimp } = require('jimp');
const { RGBLuminanceSource, BinaryBitmap, HybridBinarizer, MultiFormatReader } = require('@zxing/library');
const fs = require('fs');

async function test() {
  const imgPath = '/home/thien/Bản tải về/c4c36c62-8708-49f3-90df-750baa410a5e.jpeg';
  console.log('Đang đọc ảnh:', imgPath);
  
  const img = await Jimp.read(imgPath);
  console.log('Kích thước ảnh:', img.bitmap.width, 'x', img.bitmap.height);
  
  // Tạo luminance source
  const grayData = new Uint8ClampedArray(img.bitmap.width * img.bitmap.height);
  for (let i = 0; i < img.bitmap.width * img.bitmap.height; i++) {
    const r = img.bitmap.data[i * 4];
    const g = img.bitmap.data[i * 4 + 1];
    const b = img.bitmap.data[i * 4 + 2];
    grayData[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }
  
  const src = new RGBLuminanceSource(grayData, img.bitmap.width, img.bitmap.height);
  const binImg = new BinaryBitmap(new HybridBinarizer(src));
  const reader = new MultiFormatReader();
  
  try {
    const result = reader.decode(binImg);
    console.log('✅ Tìm thấy mã:', result.getText());
    console.log('Loại mã:', result.getBarcodeFormat().name || result.getBarcodeFormat());
  } catch (e) {
    console.log('❌ Không tìm thấy mã trong ảnh này');
    console.log('Lỗi:', e.message);
  }
}

test().catch(console.error);
