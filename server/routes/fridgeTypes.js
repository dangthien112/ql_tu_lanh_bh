const express = require('express');
const router = express.Router();
const db = require('../db');

// Lấy danh sách tất cả loại tủ
router.get('/', (req, res) => {
  try {
    const types = db.prepare('SELECT * FROM fridge_types ORDER BY name').all();
    res.json(types);
  } catch (error) {
    console.error('Lỗi lấy danh sách loại tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

// Thêm loại tủ mới
router.post('/', (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Tên loại tủ là bắt buộc' });
    }
    
    const trimmed = name.trim();
    
    // Kiểm tra trùng
    const existing = db.prepare('SELECT id FROM fridge_types WHERE name = ?').get(trimmed);
    if (existing) {
      return res.status(400).json({ error: `Loại tủ "${trimmed}" đã tồn tại` });
    }
    
    const result = db.prepare('INSERT INTO fridge_types (name) VALUES (?)').run(trimmed);
    res.json({ success: true, message: `Đã thêm loại tủ "${trimmed}"`, id: result.lastInsertRowid });
  } catch (error) {
    console.error('Lỗi thêm loại tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sửa tên loại tủ
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Tên loại tủ là bắt buộc' });
    }
    
    const trimmed = name.trim();
    
    // Kiểm tra trùng (bỏ qua chính nó)
    const existing = db.prepare('SELECT id FROM fridge_types WHERE name = ? AND id != ?').get(trimmed, id);
    if (existing) {
      return res.status(400).json({ error: `Loại tủ "${trimmed}" đã tồn tại` });
    }
    
    // Cập nhật tên
    const result = db.prepare('UPDATE fridge_types SET name = ? WHERE id = ?').run(trimmed, id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Không tìm thấy loại tủ' });
    }
    
    // Đồng thời cập nhật trong bảng fridges nếu có loại tủ này
    db.prepare('UPDATE fridges SET type = ? WHERE type = ?').run(trimmed, id === 'name' ? trimmed : name);
    
    res.json({ success: true, message: `Đã đổi tên thành "${trimmed}"` });
  } catch (error) {
    console.error('Lỗi sửa loại tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

// Xóa loại tủ
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Kiểm tra xem có tủ nào đang dùng loại tủ này không
    const usageCount = db.prepare('SELECT COUNT(*) as count FROM fridges WHERE type = ?').get(
      db.prepare('SELECT name FROM fridge_types WHERE id = ?').get(id)?.name || ''
    ).count;
    
    if (usageCount > 0) {
      return res.status(400).json({ 
        error: `Không thể xóa: ${usageCount} tủ đang sử dụng loại này. Hãy đổi loại tủ khác trước khi xóa.` 
      });
    }
    
    const result = db.prepare('DELETE FROM fridge_types WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Không tìm thấy loại tủ' });
    }
    
    res.json({ success: true, message: 'Đã xóa loại tủ' });
  } catch (error) {
    console.error('Lỗi xóa loại tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;