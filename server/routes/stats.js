const express = require('express');
const router = express.Router();
const db = require('../db');

// Lấy thống kê tổng quan
router.get('/', (req, res) => {
  try {
    // 1. Tổng số tủ
    const totalFridges = db.prepare('SELECT COUNT(*) as count FROM fridges').get().count;

    // 2. Số tủ theo loại
    const byType = db.prepare('SELECT type, COUNT(*) as count FROM fridges GROUP BY type').all();

    // 3. Thống kê số trường có 1, 2, 3, 4+ tủ
    const schoolsData = db.prepare(`
      SELECT s.id, s.name, COUNT(f.id) as fridge_count
      FROM schools s
      LEFT JOIN fridges f ON s.id = f.school_id
      GROUP BY s.id
    `).all();

    let count1 = 0, count2 = 0, count3 = 0, count4Plus = 0, unassignedSchools = 0;
    schoolsData.forEach(s => {
      const c = s.fridge_count;
      if (c === 0) unassignedSchools++;
      else if (c === 1) count1++;
      else if (c === 2) count2++;
      else if (c === 3) count3++;
      else if (c >= 4) count4Plus++;
    });

    res.json({
      totalFridges,
      byType,
      schoolDistribution: {
        count1, count2, count3, count4Plus, unassignedSchools
      },
      schools: schoolsData
    });
  } catch (error) {
    console.error('Lỗi lấy thống kê:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
