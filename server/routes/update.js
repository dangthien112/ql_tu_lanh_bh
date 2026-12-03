const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const unzipper = require('unzipper');
const { getCurrentVersion, isNewerVersion } = require('../utils/version');

// Cấu hình GitHub Repository từ biến môi trường hoặc mặc định
const GITHUB_REPO = process.env.GITHUB_REPO || 'dangthien112/ql_tu_lanh_bh';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';

// Phiên bản hiện tại của ứng dụng
const CURRENT_VERSION = getCurrentVersion();

// Timeout cho các request HTTP/HTTPS (giây)
const REQUEST_TIMEOUT = 15000;

// ---------------------------------------------------------
// Hàm helper: Thực hiện yêu cầu HTTPS an toàn với timeout
// ---------------------------------------------------------
function githubRequest(options) {
  return new Promise((resolve, reject) => {
    const req = https.get(options, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, data }));
    });
    
    req.setTimeout(REQUEST_TIMEOUT, () => {
      req.destroy();
      reject(new Error('Hết thời gian chờ kết nối đến GitHub API'));
    });
    
    req.on('error', reject);
  });
}

// ---------------------------------------------------------
// 1. API: Kiểm tra cập nhật mới nhất từ GitHub Releases
// ---------------------------------------------------------
router.get('/check', async (req, res) => {
  try {
    const options = {
      hostname: 'api.github.com',
      path: `/repos/${GITHUB_REPO}/releases/latest`,
      headers: { 
        'User-Agent': 'Refrigerator-Manager-App',
        ...(GITHUB_TOKEN ? { 'Authorization': `token ${GITHUB_TOKEN}` } : {})
      }
    };

    const result = await githubRequest(options);

    if (result.statusCode === 403) {
      return res.status(403).json({ 
        error: 'GitHub API bị giới hạn rate limit. Vui lòng thử lại sau vài phút.',
        currentVersion: CURRENT_VERSION
      });
    }
    
    if (result.statusCode === 404) {
      return res.status(404).json({ 
        error: 'Chưa có bản phát hành nào trên GitHub.',
        currentVersion: CURRENT_VERSION
      });
    }
    
    if (result.statusCode !== 200) {
      return res.status(result.statusCode).json({ 
        error: `Không thể kết nối tới GitHub (HTTP ${result.statusCode}).`
      });
    }

    const release = JSON.parse(result.data);
    const latestVersion = release.tag_name.replace(/^v/, '');
    const hasUpdate = isNewerVersion(latestVersion, CURRENT_VERSION);

    // Tìm file asset .zip trong release
    const zipAssets = release.assets.filter(a => a.name.endsWith('.zip'));
    const installerAsset = zipAssets.find(a => a.name.includes('installer') || a.name.includes('.exe')) || zipAssets[0];
    const downloadUrl = installerAsset ? installerAsset.browser_download_url : null;

    res.json({
      currentVersion: CURRENT_VERSION,
      latestVersion: latestVersion,
      hasUpdate: hasUpdate,
      releaseNotes: release.body || '',
      publishedAt: release.published_at || '',
      downloadUrl: downloadUrl,
      assets: zipAssets.map(a => ({ name: a.name, size: a.size, url: a.browser_download_url }))
    });
  } catch (err) {
    console.error('Lỗi kiểm tra cập nhật:', err.message);
    res.status(500).json({ 
      error: 'Không thể kết nối mạng hoặc xảy ra lỗi khi truy cập GitHub.',
      details: err.message,
      currentVersion: CURRENT_VERSION
    });
  }
});

// ---------------------------------------------------------
// 2. API: Tải bản cập nhật và giải nén
// ---------------------------------------------------------
router.post('/apply', async (req, res) => {
  const { downloadUrl } = req.body;
  if (!downloadUrl) {
    return res.status(400).json({ error: 'Thiếu đường dẫn tải bản cập nhật' });
  }

  const tempZipPath = path.join(__dirname, '../../temp_update.zip');
  const extractRoot = path.join(__dirname, '../../');

  try {
    // Bước 1: Tải file ZIP
    await downloadFile(downloadUrl, tempZipPath);
    
    // Bước 2: Giải nén (bỏ qua data/ và uploads/)
    await extractZip(tempZipPath, extractRoot);
    
    // Bước 3: Xóa file tạm
    fs.unlinkSync(tempZipPath);
    
    res.json({ 
      success: true, 
      message: 'Cập nhật thành công! Ứng dụng sẽ tự động khởi động lại...',
      installedVersion: CURRENT_VERSION
    });
    
    // Tự động tắt tiến trình sau 3 giây
    setTimeout(() => process.exit(0), 3000);
    
  } catch (err) {
    console.error('Lỗi cập nhật:', err);
    try { if (fs.existsSync(tempZipPath)) fs.unlinkSync(tempZipPath); } catch (_) {}
    res.status(500).json({ 
      error: 'Không thể cập nhật ứng dụng.', 
      details: err.message 
    });
  }
});

// Helper: Tải file với xử lý redirect
function downloadFile(url, destination) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destination);
    doDownload(url, file, resolve, reject);
  });
}

function doDownload(url, file, resolve, reject) {
  const protocol = url.startsWith('https') ? https : http;
  
  protocol.get(url, { timeout: REQUEST_TIMEOUT }, (response) => {
    if (response.statusCode === 301 || response.statusCode === 302) {
      return doDownload(response.headers.location, file, resolve, reject);
    }
    
    if (response.statusCode !== 200) {
      file.close();
      fs.unlink(file.path, () => {});
      return reject(new Error(`HTTP ${response.statusCode}: Không thể tải file`));
    }
    
    response.pipe(file);
    file.on('finish', () => { file.close(); resolve(file.path); });
    response.on('error', reject);
  }).on('error', reject);
}

// Helper: Giải nén ZIP bảo vệ dữ liệu user
function extractZip(zipPath, extractTo) {
  return new Promise((resolve, reject) => {
    fs.createReadStream(zipPath)
      .pipe(unzipper.Parse())
      .on('entry', (entry) => {
        const filePath = entry.path;
        
        // Bảo vệ dữ liệu người dùng
        if (filePath.startsWith('data/') || filePath.startsWith('uploads/') || filePath.startsWith('node_modules/')) {
          entry.autodrain();
          return;
        }
        
        const fullPath = path.join(extractTo, filePath);
        if (entry.type === 'Directory') {
          fs.mkdirSync(path.dirname(fullPath), { recursive: true });
          entry.autodrain();
        } else {
          fs.mkdirSync(path.dirname(fullPath), { recursive: true });
          entry.pipe(fs.createWriteStream(fullPath));
        }
      })
      .on('close', resolve)
      .on('error', reject);
  });
}

module.exports = router;
