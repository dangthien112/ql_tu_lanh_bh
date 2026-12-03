const { Jimp } = require('jimp');
const jsQR = require('jsqr');
const { RGBLuminanceSource, BinaryBitmap, HybridBinarizer, MultiFormatReader } = require('@zxing/library');
const fs = require('fs');

async function testScan() {
  const filePath = '/home/thien/Bản tải về/c4c36c62-8708-49f3-90df-750baa410a5e.jpeg';
  if (!fs.existsSync(filePath)) {
    console.log('Không tìm thấy file:', filePath);
    return;
  }

  const buffer = fs.readFileSync(filePath);
  const image = await Jimp.read(buffer);
  console.log('Kích thước ảnh:', image.bitmap.width, 'x', image.bitmap.height);

  // Resize nếu quá lớn
  if (image.bitmap.width > 1000 || image.bitmap.height > 1000) {
    image.resize({ w: 1000 });
  }

  // 1. Thử JsQR
  const code1 = jsQR(image.bitmap.data, image.bitmap.width, image.bitmap.height);
  if (code1 && code1.data) {
    console.log('✅ JsQR thành công:', code1.data);
    return;
  }
  console.log('⚠️ JsQR: Không tìm thấy');

  // 2. Thử ZXing MultiFormatReader
  const src = new RGBLuminanceSource(image.bitmap.data, image.bitmap.width, image.bitmap.height);
  const binImg = new BinaryBitmap(new HybridBinarizer(src));
  const reader = new MultiFormatReader();

  try {
    const result = reader.decode(binImg);
    console.log('✅ ZXing thành công:', result.getText(), '- Loại:', result.format);
    return;
  } catch (e) {
    console.log('⚠️ ZXing error:', e.message);
  }

  // 3. Thử với center crop 60%
  const w = image.bitmap.width;
  const h = image.bitmap.height;
  if (w > 100 && h > 100) {
    const cropped = image.clone().crop({
      x: Math.round(w * 0.2),
      y: Math.round(h * 0.2),
      w: Math.round(w * 0.6),
      h: Math.round(h * 0.6)
    });
    
    // Thử JsQR với ảnh đã cắt
    const code3 = jsQR(cropped.bitmap.data, cropped.bitmap.width, cropped.bitmap.height);
    if (code3 && code3.data) {
      console.log('✅ Center crop + JsQR thành công:', code3.data);
      return;
    }
    console.log('⚠️ Center crop + JsQR: Không tìm thấy');

    // Thử ZXing với ảnh đã cắt
    try {
      const srcCrop = new RGBLuminanceSource(cropped.bitmap.data, cropped.bitmap.width, cropped.bitmap.height);
      const binCrop = new BinaryBitmap(new HybridBinarizer(srcCrop));
      const resultCrop = reader.decode(binCrop);
      console.log('✅ Center crop + ZXing thành công:', resultCrop.getText());
      return;
    } catch (e) {
      console.log('⚠️ Center crop + ZXing error:', e.message);
    }
  }

  console.log('❌ Không tìm thấy mã trong ảnh sau tất cả các phương pháp.');
}

testScan().catch(console.error);
