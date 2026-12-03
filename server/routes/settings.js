const express = require('express');
const router = express.Router();
const db = require('../db');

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
