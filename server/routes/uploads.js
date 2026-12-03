const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { processAndSaveImage } = require('../utils/imageHelper');
const db = require('../db');
const fs = require('fs');

// Cấu hình multer để lưu trữ ảnh tạm thời
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      return cb(null, true);
    }
    cb(new Error('Chỉ chấp nhận định dạng ảnh JPEG, PNG, GIF'));
  }
});

// Route xử lý upload ảnh
router.post('/upload', upload.single('image'), async (req, res) => {
  try {
    const { qrCode, schoolName, fileType } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'Không có file được tải lên' });
    }

    // Xử lý và lưu ảnh với Jimp
    const relativePath = await processAndSaveImage(
      req.file.buffer,
      schoolName || '',
      qrCode || '',
      fileType || 'fridge'
    );

    res.json({ 
      success: true, 
      path: relativePath,
      message: 'Ảnh đã được tải lên thành công!'
    });
  } catch (error) {
    console.error('Lỗi khi upload ảnh:', error);
    res.status(500).json({ error: 'Có lỗi xảy ra khi xử lý ảnh' });
  }
});

// Route phục vụ ảnh tĩnh (đã đăng ký trong index.js, nhưng thêm API kiểm tra)
router.get('/test', (req, res) => {
  res.json({ message: 'Upload route đang hoạt động' });
});

module.exports = router;
