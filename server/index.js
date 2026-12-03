const express = require('express');
const cors = require('cors');
const path = require('path');
const os = require('os');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const publicPath = path.join(__dirname, '../client/dist');
app.use(express.static(publicPath));

// Serve thư mục uploads cho ảnh
const uploadsPath = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsPath));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server đang chạy bình thường' });
});

app.use('/api/fridges', require('./routes/fridges'));
app.use('/api/schools', require('./routes/schools'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/backup', require('./routes/backup'));
app.use('/api/fridge-types', require('./routes/fridgeTypes'));
app.use('/api/update', require('./routes/update'));
app.use('/api', require('./routes/decodeQr'));

const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
app.post('/api/upload-img', upload.single('image'), async (req, res) => {
  res.json({ success: true, message: 'Đã nhận ảnh tạm thời' });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(publicPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n==================================================`);
  console.log(`🚀 Server quản lý tủ lạnh đang chạy!`);
  console.log(`- Mở trên máy tính này: http://localhost:${PORT}`);
  
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`- Truy cập từ điện thoại (LAN): http://${net.address}:${PORT}`);
      }
    }
  }
  console.log(`==================================================\n`);
});
