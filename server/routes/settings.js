const express = require('express');
const router = express.Router();
const db = require('../db');

// Default granular lock settings for each action
const defaultLockSettings = {
  qr_locked: true,          // Khóa mã QR - không cho sửa
  type_locked: false,       // Khóa loại tủ  
  notes_locked: false,      // Khóa ghi chú
  add_locked: false,        // Khóa thêm mới
  edit_locked: false,       // Khóa sửa thông tin
  delete_locked: true,      // Khóa xóa
  transfer_locked: false    // Khóa luân chuyển
};

// Lấy toàn bộ cài đặt
router.get('/', (req, res) => {
  try {
    const list = db.prepare('SELECT * FROM settings').all();
    let settingsObj = {};
    list.forEach(item => {
      try {
        settingsObj[item.key] = JSON.parse(item.value);
      } catch (e) {
        settingsObj[item.key] = item.value;
      }
    });
    
    // Ensure lock_settings has all keys with defaults
    if (!settingsObj.lock_settings) {
      settingsObj.lock_settings = defaultLockSettings;
    } else {
      settingsObj.lock_settings = { ...defaultLockSettings, ...settingsObj.lock_settings };
    }
    
    res.json(settingsObj);
  } catch (error) {
    console.error('Lỗi lấy cài đặt:', error);
    res.status(500).json({ error: error.message });
  }
});

// Cập nhật cài đặt
router.post('/', (req, res) => {
  try {
    const { key, value } = req.body;
    const valStr = typeof value === 'object' ? JSON.stringify(value) : value;
    
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, valStr);

    res.json({ success: true, message: 'Đã cập nhật cài đặt' });
  } catch (error) {
    console.error('Lỗi cập nhật cài đặt:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
