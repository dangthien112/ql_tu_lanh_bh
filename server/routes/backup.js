const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const unzipper = require('unzipper');
const multer = require('multer');
const xlsx = require('xlsx');
const db = require('../db');

const upload = multer({ storage: multer.memoryStorage() });

// 1. Sao lưu toàn bộ (.zip) - nén DB + uploads
router.get('/download-zip', (req, res) => {
  try {
    const archive = archiver('zip', { zlib: { level: 9 } });
    const today = new Date().toISOString().slice(0, 10);
    res.attachment(`backup_tu_lanh_${today}.zip`);

    archive.pipe(res);

    // Thêm file DB
    const dbPath = path.join(__dirname, '../../data/fridge.db');
    if (fs.existsSync(dbPath)) {
      archive.file(dbPath, { name: 'data/fridge.db' });
    }

    // Thêm thư mục uploads
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (fs.existsSync(uploadsDir)) {
      archive.directory(uploadsDir, 'uploads');
    }

    archive.finalize();
  } catch (error) {
    console.error('Lỗi tạo backup zip:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Khôi phục toàn bộ (.zip)
router.post('/restore-zip', upload.single('backupFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Chưa chọn file backup .zip' });
    }

    const tempDir = path.join(__dirname, '../../temp_restore');
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tempDir, { recursive: true });

    const zipPath = path.join(tempDir, 'backup.zip');
    fs.writeFileSync(zipPath, req.file.buffer);

    // Giải nén
    await fs.createReadStream(zipPath)
      .pipe(unzipper.Extract({ path: tempDir }))
      .promise();

    // Close database tạm thời
    // Copy DB vào thư mục data/
    const extractedDb = path.join(tempDir, 'data/fridge.db');
    const targetDbPath = path.join(__dirname, '../../data/fridge.db');
    
    if (fs.existsSync(extractedDb)) {
      fs.copyFileSync(extractedDb, targetDbPath);
    }

    // Copy uploads vào thư mục uploads/
    const extractedUploads = path.join(tempDir, 'uploads');
    const targetUploads = path.join(__dirname, '../../uploads');
    if (fs.existsSync(extractedUploads)) {
      if (fs.existsSync(targetUploads)) {
        fs.rmSync(targetUploads, { recursive: true, force: true });
      }
      fs.cpSync(extractedUploads, targetUploads, { recursive: true });
    }

    // Dọn dẹp temp
    fs.rmSync(tempDir, { recursive: true, force: true });

    res.json({ success: true, message: 'Khôi phục dữ liệu thành công! Hãy tải lại trang.' });
  } catch (error) {
    console.error('Lỗi khôi phục zip:', error);
    res.status(500).json({ error: 'File zip không hợp lệ hoặc có lỗi xảy ra' });
  }
});

// 3. Xuất Excel (.xlsx)
router.get('/export-excel', (req, res) => {
  try {
    // Lấy tủ lạnh
    const fridges = db.prepare(`
      SELECT f.qr_code, f.type, f.issue_date, s.name as school_name, f.notes
      FROM fridges f
      LEFT JOIN schools s ON f.school_id = s.id
    `).all();

    // Lấy trường
    const schools = db.prepare('SELECT name, issue_date, notes FROM schools').all();

    const wb = xlsx.utils.book_new();
    const wsFridges = xlsx.utils.json_to_sheet(fridges);
    const wsSchools = xlsx.utils.json_to_sheet(schools);

    xlsx.utils.book_append_sheet(wb, wsFridges, 'Danh_sach_tu');
    xlsx.utils.book_append_sheet(wb, wsSchools, 'Danh_sach_truong');

    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="quan_ly_tu_lanh.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    console.error('Lỗi xuất excel:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

router.post('/import-excel', upload.single('schoolFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Chưa upload file' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0] || 'Danh_sach_truong';
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    if (!data || data.length === 0) {
      return res.status(400).json({ error: 'File Excel rỗng hoặc định dạng không đúng' });
    }

    let successCount = 0;
    let errorCount = 0;
    let errorMessages = [];

    data.forEach((row, idx) => {
      // Hỗ trợ 2 định dạng: name (mới) hoặc Ten_Diem_Trung (cũ)
      const schoolName = row.name || row.Ten_Diem_Trung;
      const issueDate = row.Ngay_Cap || row.issue_date || null;
      const notes = row.Ghi_Chu || row.notes || null;

      if (!schoolName) {
        errorCount++;
        errorMessages.push(`Hang ${idx + 2}: Thiếu tên điểm trường`);
        return;
      }

      // Kiểm tra trùng tên
      const existing = db.prepare('SELECT id FROM schools WHERE name = ?').get(schoolName);
      if (existing) {
        errorCount++;
        errorMessages.push(`Hang ${idx + 2}: Điểm trường "${schoolName}" đã tồn tại`);
        return;
      }

      db.prepare('INSERT INTO schools (name, issue_date, notes) VALUES (?, ?, ?)').run(
        schoolName,
        issueDate || null,
        notes || null
      );
      successCount++;
    });

    res.json({
      success: true,
      message: `Nhập thành công: ${successCount} điểm trường, ${errorCount} lỗi`,
      errors: errorMessages
    });
  } catch (error) {
    console.error('Lỗi nhập Excel:', error);
    res.status(500).json({ error: error.message });
  }
});