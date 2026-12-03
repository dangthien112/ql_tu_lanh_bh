const fs = require('fs');
const path = require('path');
const { Jimp } = require('jimp');

// Bỏ dấu tiếng Việt để tạo tên thư mục/file sạch
function removeDiacritics(str) {
  if (!str) return 'Kho_Tong';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

const UPLOADS_ROOT = path.join(__dirname, '../../uploads');

// Đảm bảo thư mục tồn tại
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// Xử lý nén và resize ảnh (max width 1200px, quality 80)
async function processAndSaveImage(inputBuffer, schoolName, qrCode, fileType, index = 0) {
  const folderName = schoolName ? removeDiacritics(schoolName) : 'Kho_Tong';
  const targetDir = path.join(UPLOADS_ROOT, folderName);
  ensureDir(targetDir);

  const cleanQr = removeDiacritics(qrCode) || 'UNKNOWN_QR';
  let suffix = fileType === 'qr' ? 'ma-qr' : 'anh-tu';
  if (fileType === 'fridge' && index > 0) {
    suffix = `anh-tu_${index}`;
  }

  const fileName = `${cleanQr}_${suffix}.jpg`;
  const outputPath = path.join(targetDir, fileName);
  const relativePath = `/uploads/${folderName}/${fileName}`;

  try {
    // Đọc ảnh bằng Jimp
    const image = await Jimp.read(inputBuffer);
    
    // Resize nếu rộng hơn 1200px
    if (image.bitmap.width > 1200) {
      image.resize({ w: 1200 });
    }

    // Ghi file với chất lượng 80%
    await image.write(outputPath, { quality: 80 });

    return relativePath;
  } catch (error) {
    console.error('Lỗi xử lý ảnh:', error);
    // Nếu lỗi Jimp, ghi file gốc trực tiếp
    fs.writeFileSync(outputPath, inputBuffer);
    return relativePath;
  }
}

// Di chuyển ảnh khi đổi trường hoặc đổi mã QR
function moveImagesOnUpdate(oldSchoolName, newSchoolName, oldQr, newQr, photos, qrPhotoPath) {
  const oldFolder = removeDiacritics(oldSchoolName);
  const newFolder = removeDiacritics(newSchoolName);
  
  const oldDir = path.join(UPLOADS_ROOT, oldFolder);
  const newDir = path.join(UPLOADS_ROOT, newFolder);
  ensureDir(newDir);

  const updatedPhotos = [];
  let updatedQrPhoto = qrPhotoPath;

  // Xử lý ảnh tủ
  if (photos && Array.isArray(photos)) {
    photos.forEach((photoPath, idx) => {
      const fileName = path.basename(photoPath);
      const oldPath = path.join(UPLOADS_ROOT, photoPath.replace('/uploads/', ''));
      
      // Đổi tên file nếu QR thay đổi hoặc đổi thư mục
      const suffix = idx === 0 ? 'anh-tu' : `anh-tu_${idx}`;
      const newFileName = `${removeDiacritics(newQr)}_${suffix}.jpg`;
      const newPath = path.join(newDir, newFileName);

      if (fs.existsSync(oldPath)) {
        fs.renameSync(oldPath, newPath);
      }
      updatedPhotos.push(`/uploads/${newFolder}/${newFileName}`);
    });
  }

  // Xử lý ảnh QR
  if (qrPhotoPath) {
    const oldQrPath = path.join(UPLOADS_ROOT, qrPhotoPath.replace('/uploads/', ''));
    const newQrFileName = `${removeDiacritics(newQr)}_ma-qr.jpg`;
    const newQrPath = path.join(newDir, newQrFileName);

    if (fs.existsSync(oldQrPath)) {
      fs.renameSync(oldQrPath, newQrPath);
    }
    updatedQrPhoto = `/uploads/${newFolder}/${newQrFileName}`;
  }

  return { updatedPhotos, updatedQrPhoto };
}

// Xóa file ảnh khi xóa tủ
function deleteFridgeImages(photos, qrPhotoPath) {
  if (photos && Array.isArray(photos)) {
    photos.forEach(p => {
      const fullPath = path.join(UPLOADS_ROOT, p.replace('/uploads/', ''));
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    });
  }
  if (qrPhotoPath) {
    const fullPath = path.join(UPLOADS_ROOT, qrPhotoPath.replace('/uploads/', ''));
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  }
}

module.exports = {
  processAndSaveImage,
  moveImagesOnUpdate,
  deleteFridgeImages,
  removeDiacritics,
  UPLOADS_ROOT
};
