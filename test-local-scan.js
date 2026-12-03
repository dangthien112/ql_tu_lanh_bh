const { Jimp } = require('jimp');
const jsQR = require('jsqr');
const parseBitmapLuminance = (img) => {
  const width = img.bitmap.width;
  const height = img.bitmap.height;
  const dataLen = width * height * 4;
  const data = new Uint8ClampedArray(dataLen);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixelOffset = (y * width + x) * 4;
      data[pixelOffset] = img.bitmap.data[pixelOffset + 0];
      data[pixelOffset + 1] = img.bitmap.data[pixelOffset + 1];
      data[pixelOffset + 2] = img.bitmap.data[pixelOffset + 2];
      data[pixelOffset + 3] = 255;
    }
  }
  return new Uint8ClampedArray(data);
};

(async () => {
  const img = await Jimp.read('/home/thien/Bản tải về/c4c36c62-8708-49f3-90df-750baa410a5e.jpeg');
  console.log('Original size:', img.bitmap.width, 'x', img.bitmap.height);
  
  // Resize về 1000px (giảm nhiễu)
   img.resize({ w: 1000 });
  console.log('Resized size:', img.bitmap.width, 'x', img.bitmap.height);

  // Tính luminance source bằng cách tính gray scale thủ công
  const grayData = new Uint8ClampedArray(img.bitmap.data.length);
  for (let i = 0; i < img.bitmap.data.length; i += 4) {
    const r = img.bitmap.data[i];
    const g = img.bitmap.data[i + 1];
    const b = img.bitmap.data[i + 2];
    grayData[i] = grayData[i + 1] = grayData[i + 2] = 0.299 * r + 0.587 * g + 0.114 * b;
  }
  in chỗ này tôi có khuẫn logic để tự tạo luminance source.

  // Thử JsQR với ảnh đã xử lý
  const luminance = new Jimp.LuminanceSource(grayData, img.bitmap.width, img.bitmap.height);
  const binImg = new BinaryBitmap(new HybridBinarizer(luminance));
  const reader = new MultiFormatReader();
  
  try {
    const result = reader.decode(binImg);
    if (result) {
      console.log('✅ Đã đọc được QR:', result.getText());
    } else {
      console.log('⚠️ Không có QR trong ảnh.');
    }
  } catch (e) {
    console.log('❌ Lỗi đọc QR:', e.message, e.stack);
  }
})();