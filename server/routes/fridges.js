const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { processAndSaveImage, moveImagesOnUpdate, deleteFridgeImages, removeDiacritics, UPLOADS_ROOT } = require('../utils/imageHelper');

// Get lock settings helper
const getLockSettings = () => {
  try {
    const setting = db.prepare("SELECT value FROM settings WHERE key = 'lock_settings'").get();
    if (setting) {
      return JSON.parse(setting.value);
    }
  } catch (e) {}
  return null;
};

const getLockSettings = () => {
  try {
    const setting = db.prepare("SELECT value FROM settings WHERE key = 'lock_settings'").get();
    if (setting) {
      return JSON.parse(setting.value);
    }
  } catch (e) {}
  return null;
};

const checkLock = (settings, action) => {
  if (!settings) return false;
  return settings[action] === true;
};

const upload = multer({ storage: multer.memoryStorage() });

// Lấy danh sách tủ (kèm tên trường)
router.get('/', (req, res) => {
  try {
    const fridges = db.prepare(`
      SELECT f.*, s.name as school_name, 
      (SELECT transfer_date FROM transfer_history WHERE fridge_id = f.id ORDER BY id DESC LIMIT 1) as last_transfer_date
      FROM fridges f
      LEFT JOIN schools s ON f.school_id = s.id
      ORDER BY f.id DESC
    `).all();

    // Parse cột photos từ JSON string thành Array an toàn
    const formatted = fridges.map(f => {
      let photos = [];
      try {
        if (f.photos) photos = JSON.parse(f.photos);
      } catch (e) {
        photos = [];
      }
      // Lấy tất cả vị trí đã đi qua từ lịch sử luân chuyển (gồm từ + đến)
      let historyLocs = [];
      try {
        const hist = db.prepare(`SELECT from_location, to_location FROM transfer_history WHERE fridge_id = ?`).all(f.id);
        const set = new Set();
        hist.forEach(h => {
          if (h.from_location) set.add(h.from_location);
          if (h.to_location) set.add(h.to_location);
        });
        // Thêm trường hiện tại vào danh sách
        if (f.school_name) set.add(f.school_name);
        historyLocs = Array.from(set);
      } catch (e) {}
      return { ...f, photos: Array.isArray(photos) ? photos : [], last_transfer_date: f.last_transfer_date, history_locations: historyLocs };
    });

    res.json(formatted);
  } catch (error) {
    console.error('Lỗi lấy danh sách tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

// Thêm tủ mới (hỗ trợ upload nhiều ảnh tủ + 1 ảnh QR)
router.post('/', upload.fields([
  { name: 'photos', maxCount: 5 },
  { name: 'qr_photo', maxCount: 1 }
]), async (req, res) => {
  try {
    // Check lock setting for add
    const lockSettings = getLockSettings();
    if (checkLock(lockSettings, 'add_locked')) {
      return res.status(403).json({ error: 'Thêm tủ đang bị khóa!' });
    }

    const { qr_code, type, issue_date, notes, school_id } = req.body;
    if (!qr_code || !type) {
      return res.status(400).json({ error: 'Mã QR và Loại tủ là bắt buộc' });
    }

    // Lấy tên trường nếu có school_id
    let schoolName = '';
    if (school_id) {
      const school = db.prepare('SELECT name FROM schools WHERE id = ?').get(parseInt(school_id));
      if (school) schoolName = school.name;
    }

    // Xử lý upload ảnh tủ
    const photos = [];
    if (req.files && req.files['photos']) {
      for (let i = 0; i < req.files['photos'].length; i++) {
        const file = req.files['photos'][i];
        const p = await processAndSaveImage(file.buffer, schoolName, qr_code, 'fridge', i);
        photos.push(p);
      }
    }

    // Xử lý upload ảnh QR
    let qrPhotoPath = null;
    if (req.files && req.files['qr_photo'] && req.files['qr_photo'][0]) {
      const file = req.files['qr_photo'][0];
      qrPhotoPath = await processAndSaveImage(file.buffer, schoolName, qr_code, 'qr', 0);
    }

    db.prepare(`
      INSERT INTO fridges (qr_code, type, issue_date, photos, qr_photo_path, notes, school_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(qr_code, type, issue_date || '', JSON.stringify(photos), qrPhotoPath || '', notes || '', school_id ? parseInt(school_id) : null);

    res.json({ success: true, message: 'Thêm tủ lạnh thành công' });
  } catch (error) {
    console.error('Lỗi thêm tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sửa tủ lạnh
router.put('/:id', upload.fields([
  { name: 'photos', maxCount: 5 },
  { name: 'qr_photo', maxCount: 1 }
]), async (req, res) => {
  try {
    // Check lock setting for edit
    const lockSettings = getLockSettings();
    if (checkLock(lockSettings, 'edit_locked')) {
      return res.status(403).json({ error: 'Chỉnh sửa thông tin tủ đang bị khóa!' });
    }

    const { id } = req.params;
    const { qr_code, type, issue_date, notes, school_id, existing_photos, existing_qr_photo } = req.body;

    const oldFridge = db.prepare('SELECT *, (SELECT name FROM schools WHERE id = school_id) as school_name FROM fridges WHERE id = ?').get(id);
    if (!oldFridge) {
      return res.status(404).json({ error: 'Không tìm thấy tủ lạnh' });
    }

    // Lấy tên trường mới
    let newSchoolName = oldFridge.school_name || 'Kho_Tong';
    if (school_id) {
      const school = db.prepare('SELECT name FROM schools WHERE id = ?').get(parseInt(school_id));
      if (school) newSchoolName = school.name;
    }

    let oldPhotos = [];
    try {
      oldPhotos = oldFridge.photos ? JSON.parse(oldFridge.photos) : [];
    } catch (e) {}

    // existing_photos là mảng các đường dẫn ảnh ĐƯỢC GIỮ LẠI sau khi sửa (client gửi)
    let photos = existing_photos ? JSON.parse(existing_photos) : [...oldPhotos];

    // Xóa các file ảnh cũ đã bị người dùng bỏ khỏi danh sách
    const keepSet = new Set(photos);
    oldPhotos.forEach(oldP => {
      if (!keepSet.has(oldP)) {
        const fullPath = path.join(UPLOADS_ROOT, oldP.replace('/uploads/', ''));
        if (fs.existsSync(fullPath)) {
          try { fs.unlinkSync(fullPath); console.log('Đã xóa ảnh cũ:', fullPath); } catch (e) {}
        }
      }
    });

    let qrPhotoPath = existing_qr_photo !== undefined ? existing_qr_photo : oldFridge.qr_photo_path;

    // Di chuyển và đổi tên file ảnh nếu đổi trường hoặc đổi mã QR
    if ((oldFridge.school_name || 'Kho_Tong') !== newSchoolName || oldFridge.qr_code !== qr_code) {
      const moved = moveImagesOnUpdate(oldFridge.school_name || 'Kho_Tong', newSchoolName, oldFridge.qr_code, qr_code, photos, qrPhotoPath);
      photos = moved.updatedPhotos;
      qrPhotoPath = moved.updatedQrPhoto;
    }

    // Upload thêm ảnh mới nếu có
    if (req.files && req.files['photos']) {
      for (let i = 0; i < req.files['photos'].length; i++) {
        const file = req.files['photos'][i];
        const p = await processAndSaveImage(file.buffer, newSchoolName, qr_code, 'fridge', photos.length + i);
        photos.push(p);
      }
    }

    if (req.files && req.files['qr_photo'] && req.files['qr_photo'][0]) {
      const file = req.files['qr_photo'][0];
      qrPhotoPath = await processAndSaveImage(file.buffer, newSchoolName, qr_code, 'qr', 0);
    }

    // Nếu đổi trường, ghi nhận lịch sử luân chuyển
    const oldSchoolId = oldFridge.school_id;
    const newSchoolId = school_id && school_id !== 'null' && school_id !== '' ? parseInt(school_id) : null;

    if (oldSchoolId !== newSchoolId) {
      const fromLoc = oldFridge.school_name || 'Kho Tổng';
      const toLoc = newSchoolId ? newSchoolName : 'Kho Tổng';
      
      db.prepare(`
        INSERT INTO transfer_history (fridge_id, from_location, to_location, transfer_date, notes)
        VALUES (?, ?, ?, datetime('now', 'localtime'), ?)
      `).run(id, fromLoc, toLoc, `Luân chuyển từ ${fromLoc} sang ${toLoc}`);
    }

    // Cập nhật DB
    db.prepare(`
      UPDATE fridges 
      SET qr_code = ?, type = ?, issue_date = ?, photos = ?, qr_photo_path = ?, notes = ?, school_id = ?
      WHERE id = ?
    `).run(qr_code, type, issue_date, JSON.stringify(photos), qrPhotoPath, notes, newSchoolId, id);

    res.json({ success: true, message: 'Cập nhật tủ lạnh thành công' });
  } catch (error) {
    console.error('Lỗi sửa tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

// Xóa tủ lạnh
router.delete('/:id', (req, res) => {
  try {
    // Check lock setting for delete
    const lockSettings = getLockSettings();
    if (checkLock(lockSettings, 'delete_locked')) {
      return res.status(403).json({ error: 'Xóa tủ đang bị khóa!' });
    }

    const { id } = req.params;
    const { deleteImages } = req.query;

    const fridge = db.prepare('SELECT photos, qr_photo_path FROM fridges WHERE id = ?').get(id);

    if (deleteImages === 'true' && fridge) {
      deleteFridgeImages(fridge.photos, fridge.qr_photo_path);
    }

    db.prepare('DELETE FROM transfer_history WHERE fridge_id = ?').run(id);
    db.prepare('DELETE FROM fridges WHERE id = ?').run(id);

    res.json({ success: true, message: 'Xóa tủ lạnh thành công' });
  } catch (error) {
    console.error('Lỗi xóa tủ:', error);
    res.status(500).json({ error: error.message });
  }
});

// Lấy lịch sử luân chuyển của 1 tủ
router.get('/:id/history', (req, res) => {
  try {
    const history = db.prepare(`SELECT * FROM transfer_history WHERE fridge_id = ? ORDER BY id ASC`).all(req.params.id);
    res.json(history);
  } catch (error) {
    console.error('Lỗi lấy lịch sử:', error);
    res.status(500).json({ error: error.message });
  }
});

// Luân chuyển tủ lạnh sang điểm trường mới
router.post('/:id/transfer', async (req, res) => {
  try {
    // Check lock setting for transfer
    const lockSettings = getLockSettings();
    if (checkLock(lockSettings, 'transfer_locked')) {
      return res.status(403).json({ success: false, error: 'Luân chuyển tủ đang bị khóa!' });
    }

    const { id } = req.params;
    const { school_id, transfer_date, notes } = req.body;

    // Kiểm tra tủ có tồn tại không
    const oldFridge = db.prepare('SELECT *, (SELECT name FROM schools WHERE id = school_id) as school_name FROM fridges WHERE id = ?').get(id);
    if (!oldFridge) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy tủ lạnh' });
    }

    // Xác định điểm trường mới
    let newSchoolName = oldFridge.school_name || 'Kho Tổng';
    let newSchoolId = null;

    if (school_id && school_id !== '' && school_id !== 'null') {
      newSchoolId = parseInt(school_id);
      const school = db.prepare('SELECT name FROM schools WHERE id = ?').get(newSchoolId);
      if (school) {
        newSchoolName = school.name;
      } else {
        return res.status(400).json({ success: false, error: 'Điểm trường không tồn tại' });
      }
    } else {
      newSchoolId = null;
      newSchoolName = 'Kho Tổng';
    }

    // Di chuyển ảnh nếu đổi trường
    const oldSchoolName = oldFridge.school_name || 'Kho_Tong';
    const newFolderName = removeDiacritics(newSchoolName);
    
    let photos = oldFridge.photos ? JSON.parse(oldFridge.photos) : [];
    let qrPhotoPath = oldFridge.qr_photo_path || '';
    let updatedPhotos = [...photos];
    let updatedQrPhoto = qrPhotoPath;

    // Chỉ di chuyển ảnh nếu thực sự đổi trường
    if (oldFridge.school_id != newSchoolId) {
      const moved = moveImagesOnUpdate(
        oldFridge.school_name || 'Kho_Tong',
        newSchoolName,
        oldFridge.qr_code,
        oldFridge.qr_code,
        photos,
        qrPhotoPath
      );
      updatedPhotos = moved.updatedPhotos;
      updatedQrPhoto = moved.updatedQrPhoto;
    }

    // Cập nhật tủ lạnh
    db.prepare(`
      UPDATE fridges 
      SET school_id = ?
      WHERE id = ?
    `).run(newSchoolId, id);

    // Cập nhật đường dẫn ảnh trong DB
    db.prepare(`
      UPDATE fridges 
      SET photos = ?, qr_photo_path = ?
      WHERE id = ?
    `).run(JSON.stringify(updatedPhotos), updatedQrPhoto, id);

    // Ghi nhận lịch sử luân chuyển
    const fromLocation = oldFridge.school_name || 'Kho Tổng';
    const toLocation = newSchoolName;
    const transferDate = transfer_date || new Date().toISOString().split('T')[0];
    const finalNotes = notes || `Luân chuyển từ ${fromLocation} sang ${toLocation}`;

    db.prepare(`
      INSERT INTO transfer_history (fridge_id, from_location, to_location, transfer_date, notes)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, fromLocation, toLocation, transferDate, finalNotes);

    res.json({ success: true, message: `Đã luân chuyển tủ ${oldFridge.qr_code} từ ${fromLocation} sang ${toLocation}` });
  } catch (error) {
    console.error('Lỗi luân chuyển tủ:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;