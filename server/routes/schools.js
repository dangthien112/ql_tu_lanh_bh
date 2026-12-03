const express = require('express');
const router = express.Router();
const db = require('../db');

// Lấy danh sách trường + số lượng tủ theo loại
router.get('/', (req, res) => {
  try {
    const schools = db.prepare(`
      SELECT s.*, COUNT(f.id) as total_fridges
      FROM schools s
      LEFT JOIN fridges f ON s.id = f.school_id
      GROUP BY s.id
      ORDER BY s.name ASC
    `).all();
    res.json(schools);
  } catch (error) {
    console.error('Lỗi lấy danh sách trường:', error);
    res.status(500).json({ error: error.message });
  }
});

// Thêm trường mới
router.post('/', (req, res) => {
  try {
    const { name, issue_date, notes } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Tên điểm trường là bắt buộc' });
    }

    db.prepare('INSERT INTO schools (name, issue_date, notes) VALUES (?, ?, ?)').run(
      name, issue_date || '', notes || ''
    );
    const result = db.prepare('SELECT last_insert_rowid() as id').get();
    res.json({ success: true, message: 'Thêm điểm trường thành công', id: Number(result.id) });
  } catch (error) {
    console.error('Lỗi thêm trường:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sửa trường
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, issue_date, notes } = req.body;

    db.prepare('UPDATE schools SET name = ?, issue_date = ?, notes = ? WHERE id = ?').run(
      name, issue_date, notes, id
    );
    res.json({ success: true, message: 'Cập nhật điểm trường thành công' });
  } catch (error) {
    console.error('Lỗi sửa trường:', error);
    res.status(500).json({ error: error.message });
  }
});

// Xóa trường
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Đưa các tủ thuộc trường này về kho (school_id = NULL)
    db.prepare('UPDATE fridges SET school_id = NULL WHERE school_id = ?').run(id);
    db.prepare('DELETE FROM schools WHERE id = ?').run(id);

    res.json({ success: true, message: 'Xóa điểm trường thành công' });
  } catch (error) {
    console.error('Lỗi xóa trường:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
