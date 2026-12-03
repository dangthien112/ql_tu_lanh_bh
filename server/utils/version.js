// Cấu hình hệ thống - Quản lý phiên bản và so sánh SemVer
const path = require('path');
const fs = require('fs');

/**
 * Lấy phiên bản hiện tại của ứng dụng
 * Ưu tiên đọc từ file .version, fallback vào package.json
 */
function getCurrentVersion() {
  try {
    const versionFile = path.join(__dirname, '../../.version');
    if (fs.existsSync(versionFile)) {
      const version = fs.readFileSync(versionFile, 'utf8').trim();
      if (version && /^\d+\.\d+\.\d+$/.test(version)) {
        return version;
      }
    }
  } catch (e) {
    console.log('Không đọc được file .version, sử dụng package.json');
  }
  
  // Fallback vào package.json
  try {
    const packageJson = require('../../package.json');
    return packageJson.version || '1.0.0';
  } catch (e) {
    return '1.0.0';
  }
}

/**
 * So sánh Semantic Versioning (SemVer)
 * @param {string} a - Phiên bản thứ nhất
 * @param {string} b - Phiên bản thứ hai
 * @returns {number} 1 nếu a > b, -1 nếu a < b, 0 nếu bằng nhau
 */
function compareVersions(a, b) {
  // Loại bỏ ký tự 'v' nếu có
  const cleanA = String(a).replace(/^v/, '');
  const cleanB = String(b).replace(/^v/, '');
  
  const va = cleanA.split('.').map(n => parseInt(n, 10) || 0);
  const vb = cleanB.split('.').map(n => parseInt(n, 10) || 0);
  
  // So sánh từng phần: major, minor, patch
  for (let i = 0; i < Math.max(va.length, vb.length); i++) {
    const x = va[i] || 0;
    const y = vb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  
  return 0;
}

/**
 * Kiểm tra xem phiên bản mới có thực sự mới hơn không
 * @param {string} latestVersion - Phiên bản mới nhất từ GitHub
 * @param {string} currentVersion - Phiên bản hiện tại
 * @returns {boolean}
 */
function isNewerVersion(latestVersion, currentVersion) {
  return compareVersions(latestVersion, currentVersion) > 0;
}

module.exports = {
  getCurrentVersion,
  compareVersions,
  isNewerVersion
};
