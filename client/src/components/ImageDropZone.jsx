import React, { useState, useRef, useEffect } from 'react';
import { readBarcodesFromImageData, setZXingModuleOverrides } from 'zxing-wasm/reader';

// Cấu hình để tải file wasm cục bộ không phụ thuộc internet
setZXingModuleOverrides({
  locateFile: (path) => {
    if (path.endsWith('.wasm')) {
      return '/zxing_reader.wasm';
    }
    return path;
  }
});

export default function ImageDropZone({ onImageSelected, onQRCodeDetected, label = "Kéo thả ảnh hoặc bấm để chọn", scanQr = true }) {
  const [preview, setPreview] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef(null);

  const processFile = async (file) => {
    if (!file) return;

    // Hiển thị preview ảnh
    const previewReader = new FileReader();
    previewReader.onload = (e) => {
      setPreview(e.target.result);
    };
    previewReader.readAsDataURL(file);

    if (onImageSelected) onImageSelected(file);

    // Chỉ quét QR khi prop scanQr = true (chỉ dùng cho ô "Ảnh Mã QR")
    if (!scanQr) return;

    // Khởi động quét QR
    setIsScanning(true);
    try {
      // --- BƯỚC 1: Đọc file dưới dạng ImageBitmap để giữ nguyên kích thước gốc ---
      const imageBitmap = await createImageBitmap(file);
      const width = imageBitmap.width;
      const height = imageBitmap.height;
      console.log(`📷Ảnh gốc: ${width}x${height}`);

      // --- BƯỚC 2: Vẽ lên canvas để lấy ImageData ---
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imageBitmap, 0, 0, width, height);
      
      const imageData = ctx.getImageData(0, 0, width, height);

      // --- BƯỚC 3: Quét ảnh gốc bằng zxing-wasm/reader ---
      const options = {
        tryHarder: true,
        tryRotate: true,
        tryInvert: true,
        formats: ['QRCode']
      };

      console.log('🔄 Đang quét ảnh gốc với zxing-wasm...');
      let results = await readBarcodesFromImageData(imageData, options);

      if (results && results.length > 0 && results[0]?.text) {
        const text = results[0].text;
        console.log('✅ Quét thành công (ảnh gốc):', text);
        if (onQRCodeDetected) onQRCodeDetected(text);
        return;
      }

      // --- BƯỚC 4: Multi-crop nếu ảnh gốc chưa quét được ---
      console.log('⚠️ Không tìm thấy QR ở ảnh gốc, thử Multi-crop...');

      const scale = 0.6;
      const cropWidth = Math.round(width * scale);
      const cropHeight = Math.round(height * scale);
      const cropX = Math.round((width - cropWidth) / 2);
      const cropY = Math.round((height - cropHeight) / 2);

      // Crop trung tâm
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = cropWidth;
      cropCanvas.height = cropHeight;
      const cropCtx = cropCanvas.getContext('2d');
      cropCtx.drawImage(canvas, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
      const cropImageData = cropCtx.getImageData(0, 0, cropWidth, cropHeight);

      results = await readBarcodesFromImageData(cropImageData, options);
      if (results && results.length > 0 && results[0]?.text) {
        const text = results[0].text;
        console.log('✅ Quét thành công (vùng trung tâm):', text);
        if (onQRCodeDetected) onQRCodeDetected(text);
        return;
      }

      // Crop các góc
      const corners = [
        { name: 'top-left', x: 0, y: 0 },
        { name: 'top-right', x: width - cropWidth, y: 0 },
        { name: 'bottom-left', x: 0, y: height - cropHeight },
        { name: 'bottom-right', x: width - cropWidth, y: height - cropHeight }
      ];

      for (const corner of corners) {
        const cornerCanvas = document.createElement('canvas');
        cornerCanvas.width = cropWidth;
        cornerCanvas.height = cropHeight;
        const cornerCtx = cornerCanvas.getContext('2d');
        cornerCtx.drawImage(canvas, corner.x, corner.y, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
        const cornerImageData = cornerCtx.getImageData(0, 0, cropWidth, cropHeight);

        results = await readBarcodesFromImageData(cornerImageData, options);
        if (results && results.length > 0 && results[0]?.text) {
          const text = results[0].text;
          console.log(`✅ Quét thành công (${corner.name}):`, text);
          if (onQRCodeDetected) onQRCodeDetected(text);
          return;
        }
      }

      // --- BƯỚC 5: Fallback server ---
      console.log('❌ Không tìm thấy qua client zxing-wasm. Gọi server fallback...');
      await fallbackServerDecode(file);

    } catch (err) {
      console.error('❌ Lỗi trong quá trình quét QR:', err);
      await fallbackServerDecode(file);
    } finally {
      setIsScanning(false);
    }
  };

  const fallbackServerDecode = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await fetch('http://localhost:3001/api/decode-qr', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success && data.qrCode) {
        console.log('✅ Server fallback tìm thấy:', data.qrCode);
        if (onQRCodeDetected) onQRCodeDetected(data.qrCode);
      } else {
        console.log('❌ Server cũng không tìm thấy mã QR.');
        alert('❌ Không tìm thấy mã QR trong ảnh (hãy thử ảnh rõ hơn hoặc nhập tay).');
      }
    } catch (e) {
      console.error('❌ Lỗi kết nối server:', e);
      alert('❌ Lỗi kết nối server.');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div 
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      style={{
        border: `2px dashed ${dragOver ? '#007bff' : '#ccc'}`,
        borderRadius: '8px',
        padding: '16px',
        textAlign: 'center',
        background: dragOver ? '#f0f8ff' : '#fafafa',
        cursor: 'pointer',
        position: 'relative',
        minHeight: '120px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={(e) => e.target.files[0] && processFile(e.target.files[0])} 
        accept="image/*" 
        style={{ display: 'none' }} 
      />
      
      {preview ? (
        <div style={{ position: 'relative' }}>
          <img src={preview} alt="Preview" style={{ maxHeight: '100px', maxWidth: '100%', borderRadius: '4px' }} />
          <p style={{ fontSize: '12px', color: '#666', margin: '4px 0 0 0' }}>
            {isScanning ? '🔄 Đang quét...' : 'Bấm hoặc kéo thả để đổi ảnh'}
          </p>
        </div>
      ) : (
        <div>
          <span style={{ fontSize: '28px' }}>📷</span>
          <p style={{ margin: '8px 0 0 0', fontSize: '14px', color: '#555' }}>{label}</p>
          <span style={{ fontSize: '12px', color: '#888' }}>(Hỗ trợ quét QR cục bộ & server)</span>
        </div>
      )}
    </div>
  );
}