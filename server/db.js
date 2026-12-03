const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '../data/fridge.db');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const database = new Database(dbPath);
database.pragma('journal_mode = WAL');
database.pragma('foreign_keys = ON');

// Khởi tạo bảng
database.exec(`CREATE TABLE IF NOT EXISTS schools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  issue_date TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

database.exec(`CREATE TABLE IF NOT EXISTS fridges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qr_code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  issue_date TEXT,
  photos TEXT,
  qr_photo_path TEXT,
  notes TEXT,
  school_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE SET NULL
)`);

database.exec(`CREATE TABLE IF NOT EXISTS transfer_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fridge_id INTEGER,
  from_location TEXT,
  to_location TEXT,
  transfer_date TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (fridge_id) REFERENCES fridges(id) ON DELETE CASCADE
)`);

database.exec(`CREATE TABLE IF NOT EXISTS fridge_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

// Seed mặc định cho lock settings (granular permissions)
database.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES ('locked', 'false')`).run();
database.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES ('visible_columns', '{"qr":true,"type":true,"date":true,"school":true,"notes":true}')`).run();
database.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES ('lock_settings', '{"qr_locked":true,"type_locked":false,"notes_locked":false,"add_locked":false,"edit_locked":false,"delete_locked":true,"transfer_locked":false}')`).run();

// Seed mặc định cho các loại tủ (chỉ chèn khi bảng hoàn toàn trống)
const countTypes = database.prepare('SELECT COUNT(*) as count FROM fridge_types').get().count;
if (countTypes === 0) {
  const defaultTypes = ['Inverter', 'Thường', 'Mini', 'Đông'];
  defaultTypes.forEach(typeName => {
    try {
      database.prepare(`INSERT OR IGNORE INTO fridge_types (name) VALUES (?)`).run(typeName);
    } catch (e) {
      // Bỏ qua nếu đã tồn tại
    }
  });
}

module.exports = database;
