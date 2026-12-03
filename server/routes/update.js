const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const https = require('https');
const unzipper = require('unzipper');

// Cấu hình GitHub Repository (thay đổi sau này theo repo thực tế)
// Ví dụ: 'username/repository-name'
// Repository này nên chứa file .zip đã build sẵn hoặc file cài đặt cập nhật.
const GITHUB_REPO = process.env.GITHUB_REPO || 'dangthien112/ql_tu_lanh_bh';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';

// Đọc phiên bản hiện tại từ package.json của ứng dụng
const packageJson = require('../../package.json');
const CURRENT_VERSION = packageJson.version;

// ---------------------------------------------------------
// 1. API: Kiểm tra cập nhật mới nhất từ GitHub Releases
// ---------------------------------------------------------
router.get('/check', (req, res) => {
  const options = {
    hostname: 'api.github.com',
    path: `/repos/${GITHUB_REPO}/releases/latest`,
    headers: { 
      'User-Agent': 'Refrigerator-Manager-App',
      ...(GITHUB_TOKEN ? { 'Authorization': `token ${GITHUB_TOKEN}` } : {})
    }
  };

  https.get(options, (githubRes) => {
    let data = '';
    githubRes.on('data', chunk => data += chunk);
    githubRes.on('end', () => {
      try {
        if (githubRes.statusCode !== 200) {
          return res.status(400).json({ error: 'Không thể kết nối tới GitHub hoặc chưa có Release nào.' });
        }
        const release = JSON.parse(data);
        // Tag name thường là "v1.0.0", cần loại bỏ dấu 'v' để so sánh
        const latestVersion = release.tag_name.replace(/^v/, '');
        
        // Tìm file asset đuôi .zip trong release (nếu có)
        const asset = release.assets.find(a => a.name.endsWith('.zip'));
        const downloadUrl = asset ? asset.browser_download_url : null;

        // So sánh version (giả lập hàm so sánh đơn giản)
        const v1 = latestVersion.split('.').map(Number);
        const v2 = CURRENT_VERSION.split('.').map(Number);
        const hasUpdate = v1[0] > v2[0] || (v1[0] === v2[0] && v1[1] > v2[1]) || (v1[0] === v2[0] && v1[1] === v2[1] && v1[2] > v2[2]);

        res.json({
          currentVersion: CURRENT_VERSION,
          latestVersion: latestVersion,
          hasUpdate: hasUpdate,
          releaseNotes: release.body || '',
          downloadUrl: downloadUrl
        });
      } catch (err) {
        console.error('Lỗi phân tích JSON từ GitHub:', err);
        res.status(500).json({ error: 'Lỗi xử lý dữ liệu từ GitHub' });
      }
    });
  }).on('error', (err) => {
    console.error('Lỗi gọi GitHub API:', err);
    res.status(500).json({ error: 'Không thể kết nối mạng tới GitHub' });
  });
});

// ---------------------------------------------------------
// 2. API: Tải bản cập nhật và giải nén (chỉ giải nén file trừ data/uploads)
// ---------------------------------------------------------
router.post('/apply', async (req, res) => {
  const { downloadUrl } = req.body;
  if (!downloadUrl) {
    return res.status(400).json({ error: 'Thiếu đường dẫn tải bản cập nhật' });
  }

  const tempZipPath = path.join(__dirname, '../../temp_update.zip');
  const extractRoot = path.join(__dirname, '../../'); // Nơi cài đặt ứng dụng

  // Bước 1: Tải file ZIP về đường tạm
  const file = fs.createWriteStream(tempZipPath);
  https.get(downloadUrl, (response) => {
    // Xử lý chuyển hướng (redirect) thường có từ GitHub
    if (response.statusCode === 302 || response.statusCode === 301) {
      return https.get(response.headers.location, (redirectRes) => {
        redirectRes.pipe(file);
        file.on('finish', () => {
          file.close();
          finishDownload();
        });
      });
    }

    response.pipe(file);
    file.on('finish', () => {
      file.close();
      finishDownload();
    });
  }).on('error', (err) => {
    fs.unlink(tempZipPath, () => {});
    return res.status(500).json({ error: 'Lỗi tải file cập nhật: ' + err.message });
  });

  // Bước 2: Hàm xử lý sau khi tải xong
  function finishDownload() {
    try {
      // Giải nén file ZIP nhưng BỎ QUA thư mục data và uploads để bảo vệ dữ liệu người dùng
      fs.createReadStream(tempZipPath)
        .pipe(unzipper.Parse())
        .on('entry', function (entry) {
          const filePath = entry.path;
          // Chỉ xử lý nếu đường dẫn bắt đầu bằng 'data/' hoặc 'uploads/' thì bỏ qua (tự drain)
          if (filePath.startsWith('data/') || filePath.startsWith('uploads/')) {
            entry.autodrain();
            return;
          }

          // Xây dựng đường dẫn đầy đủ để ghi đè
          const fullPath = path.join(extractRoot, filePath);
          if (entry.type === 'Directory') {
            // Nếu là thư mục, tạo thư mục nếu chưa tồn tại
            if (!fs.existsSync(fullPath)) {
              fs.mkdirSync(fullPath, { recursive: true });
            }
            entry.autodrain();
          } else {
            // Đảm bảo thư mục cha tồn tại
            const dir = path.dirname(fullPath);
            if (!fs.existsSync(dir)) {
              fs.mkdirSync(dir, { recursive: true });
            }
            // Ghi file vào đường dẫn đầy đủ
            entry.pipe(fs.createWriteStream(fullPath));
          }
        })
        .on('close', () => {
          // Xóa file zip tạm thời
          fs.unlink(tempZipPath, () => {
            // Thông báo thành công và yêu cầu khởi động lại ứng dụng
            res.json({ success: true, message: 'Cập nhật thành công! Vui lòng khởi động lại ứng dụng.' });
            // Tự động tắt tiến trình sau 2s để người dùng có thể khởi động lại bản mới
            setTimeout(() => {
              process.exit(0);
            }, 2000);
          });
        });
    } catch (err) {
      console.error('Lỗi giải nén:', err);
      res.status(500).json({ error: 'Lỗi giải nén bản cập nhật: ' + err.message });
    }
  }
});

module.exports = router;