const express = require('express');
const router = express.Router();
const multer = require('multer');
const { Jimp } = require('jimp');
const { readBarcodesFromImageData, setZXingModuleOverrides } = require('zxing-wasm/reader');
const path = require('path');

const upload = multer({ storage: multer.memoryStorage() });

// Cấu hình locateFile cho server-side (dùng node fs)
setZXingModuleOverrides({
  locateFile: (p) => {
    if (p.endsWith('.wasm')) {
      return path.join(__dirname, '../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm');
    }
    return p;
  },
  // Custom fetch cho node.js để đọc file wasm trực tiếp từ đĩa
  mainScriptUrlOrBlob: path.join(__dirname, '../node_modules/zxing-wasm/dist/reader/index.js')
});

router.post('/decode-qr', upload.single('image'), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.json({ success: false, message: 'Không có file ảnh' });
    }

    let image;
    try {
      image = await Jimp.read(req.file.buffer);
    } catch (e) {
      return res.json({ success: false, message: 'Không thể đọc ảnh' });
    }

    console.log(`📷 Server decode-qr nhận ảnh: ${image.bitmap.width}x${image.bitmap.height}`);

    const imageData = {
      data: new Uint8ClampedArray(image.bitmap.data),
      width: image.bitmap.width,
      height: image.bitmap.height
    };

    const options = {
      tryHarder: true,
      tryRotate: true,
      tryInvert: true,
      formats: ['QRCode']
    };

    const results = await readBarcodesFromImageData(imageData, options);

    if (results && results.length > 0 && results[0]?.text) {
      const text = results[0].text;
      console.log(`✅ Server đọc QR thành công: ${text}`);
      return res.json({ success: true, qrCode: text });
    }

    console.log('❌ Server không tìm thấy mã QR trong ảnh');
    return res.json({ success: false, message: 'Không tìm thấy mã QR trong ảnh' });

  } catch (error) {
    console.error('❌ Lỗi server decode-qr:', error);
    return res.json({ success: false, message: error.message });
  }
});

module.exports = router;