import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import axios from 'axios';

export default function Settings({ isLocked, onLockChange }) {
  const [backupFile, setBackupFile] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [message, setMessage] = useState('');
  const [types, setTypes] = useState([]);
  const [newTypeName, setNewTypeName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  // State cho cập nhật phần mềm
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');

  // State cho lock settings tùy chỉnh
  const [lockSettings, setLockSettings] = useState({
    qr_locked: true,
    type_locked: false,
    notes_locked: false,
    add_locked: false,
    edit_locked: false,
    delete_locked: true,
    transfer_locked: false
  });

  // Tự động kiểm tra cập nhật khi mở trang Settings
  useEffect(() => {
    checkAppUpdate();
  }, []);

  // Load danh sách loại tủ và lock settings
  useEffect(() => {
    api.getFridgeTypes().then(setTypes).catch(console.error);
    api.getSettings().then(res => {
      if (res.lock_settings) {
        setLockSettings(res.lock_settings);
      }
    }).catch(console.error);
  }, []);

  // Thêm loại tủ mới
  const handleAddType = async () => {
    if (!newTypeName.trim()) return;
    try {
      const res = await api.addFridgeType({ name: newTypeName });
      setTypes([...types, { id: res.id, name: newTypeName.trim() }]);
      setNewTypeName('');
    } catch (err) {
      alert(err.response?.data?.error || 'Thêm thất bại');
    }
  };

  // Bắt đầu sửa
  const startEdit = (t) => {
    setEditingId(t.id);
    setEditingName(t.name);
  };

  // Lưu sửa
  const saveEdit = async () => {
    if (!editingName.trim()) return;
    try {
      await api.updateFridgeType(editingId, { name: editingName });
      setTypes(types.map(t => t.id === editingId ? { ...t, name: editingName.trim() } : t));
      setEditingId(null);
      setEditingName('');
    } catch (err) {
      alert(err.response?.data?.error || 'Sửa thất bại');
    }
  };

  // Xóa loại tủ
  const handleDeleteType = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa loại tủ này?')) return;
    try {
      await api.deleteFridgeType(id);
      setTypes(types.filter(t => t.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  const toggleLock = async () => {
    const newState = !isLocked;
    await api.updateSetting('locked', newState ? 'true' : 'false');
    onLockChange(newState);
  };

  // Cập nhật lock setting
  const updateLockSetting = async (key, value) => {
    const newSettings = { ...lockSettings, [key]: value };
    setLockSettings(newSettings);
    await api.updateSetting('lock_settings', newSettings);
  };

  // Kiểm tra cập nhật từ GitHub
  const checkAppUpdate = async () => {
    setUpdateMessage('Đang kiểm tra cập nhật từ GitHub...');
    try {
      const res = await api.checkForUpdate();
      setUpdateInfo(res);
      if (!res.hasUpdate) {
        setUpdateMessage(`Bạn đang dùng phiên bản mới nhất (v${res.currentVersion})`);
      } else {
        setUpdateMessage(`Có phiên bản mới: v${res.latestVersion}!`);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Lỗi kết nối';
      setUpdateMessage('Không thể kiểm tra cập nhật: ' + errorMsg);
    }
  };

  // Áp dụng bản cập nhật
  const handleApplyUpdate = async () => {
    if (!updateInfo?.downloadUrl) {
      setUpdateMessage('Không tìm thấy link tải bản cập nhật.');
      return;
    }
    
    if (!window.confirm('Hệ thống sẽ tải bản cập nhật và cài đặt tự động.\nDữ liệu trường và tủ của bạn sẽ được giữ nguyên an toàn.\n\nBạn có muốn tiếp tục?')) return;

    setUpdating(true);
    setUpdateMessage('Đang tải và cài đặt bản cập nhật...');
    try {
      const res = await api.applyUpdate(updateInfo.downloadUrl);
      setUpdateMessage(res.message || 'Cập nhật thành công! Ứng dụng sẽ tự động khởi động lại.');
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Lỗi cập nhật';
      setUpdateMessage('Lỗi cập nhật: ' + errorMsg);
    } finally {
      setUpdating(false);
    }
  };

  const handleExportExcel = () => {
    window.open('http://localhost:3001/api/backup/export-excel', '_blank');
  };

  const handleImportSchoolsExcel = async (e) => {
    e.preventDefault();
    if (!importFile) {
      alert('Vui lòng chọn file Excel (.xlsx) chứa danh sách điểm trường');
      return;
    }
    const formData = new FormData();
    formData.append('schoolFile', importFile);
    try {
      const res = await api.importSchoolsExcel(formData);
      alert(res.message || 'Nhập thành công!');
      setImportFile(null);
      window.location.reload(); // Reload để cập nhật danh sách điểm trường
    } catch (err) {
      alert('Lỗi nhập: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleBackupZip = () => {
    window.open('http://localhost:3001/api/backup/download-zip', '_blank');
  };

  const handleRestoreZip = async (e) => {
    e.preventDefault();
    if (!backupFile) {
      alert('Vui lòng chọn file backup .zip');
      return;
    }
    if (!window.confirm('Khôi phục sẽ ghi đè toàn bộ dữ liệu và hình ảnh hiện tại. Bạn có chắc chắn?')) {
      return;
    }
    const formData = new FormData();
    formData.append('backupFile', backupFile);
    try {
      const res = await axios.post('http://localhost:3001/api/backup/restore-zip', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMessage(res.data.message);
      alert(res.data.message);
      window.location.reload();
    } catch (err) {
      alert('Khôi phục thất bại: ' + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div>
      <h2>Cài đặt hệ thống & Sao lưu</h2>

      {/* Quản lý loại tủ */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
        <h3>🏷️ Quản lý Loại tủ lạnh</h3>
        <p style={{ color: '#666' }}>Thêm, sửa hoặc xóa các loại tủ lạnh để sử dụng khi nhập dữ liệu.</p>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '12px' }}>
          <thead>
            <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
              <th style={{ padding: '8px', textAlign: 'left' }}>STT</th>
              <th style={{ padding: '8px', textAlign: 'left' }}>Tên loại tủ</th>
              <th style={{ padding: '8px', textAlign: 'center' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {(Array.isArray(types) ? types : []).map((t, idx) => (
              <tr key={t.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '8px' }}>{idx + 1}</td>
                <td style={{ padding: '8px' }}>
                  {editingId === t.id ? (
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                      style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #ccc', width: '150px' }}
                      autoFocus
                    />
                  ) : (
                    t.name
                  )}
                </td>
                <td style={{ padding: '8px', textAlign: 'center' }}>
                  {editingId === t.id ? (
                    <>
                      <button onClick={saveEdit} style={{ marginRight: '6px', padding: '4px 10px', background: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>✓</button>
                      <button onClick={() => setEditingId(null)} style={{ padding: '4px 10px', background: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>✕</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => startEdit(t)} style={{ marginRight: '6px', padding: '4px 10px', background: '#ffc107', color: '#333', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Sửa</button>
                      <button onClick={() => handleDeleteType(t.id)} style={{ padding: '4px 10px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Xóa</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', gap: '8px', marginTop: '16px', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Nhập tên loại tủ mới..."
            value={newTypeName}
            onChange={(e) => setNewTypeName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddType()}
            style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid #ccc', flex: 1, maxWidth: '300px' }}
          />
          <button onClick={handleAddType} style={{ background: '#28a745', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>+ Thêm</button>
        </div>
      </div>

      {/* Cài đặt khóa chỉnh sửa theo từng mục */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
        <h3>🔒 Khóa tùy chọn các trường</h3>
        <p style={{ color: '#666' }}>Chọn các mục cần khóa để tránh nhân viên thao tác nhầm lẫn.</p>
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Mã QR - Không cho sửa mã QR</span>
            <input type="checkbox" checked={lockSettings.qr_locked} onChange={(e) => updateLockSetting('qr_locked', e.target.checked)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Loại tủ - Không cho sửa loại tủ</span>
            <input type="checkbox" checked={lockSettings.type_locked} onChange={(e) => updateLockSetting('type_locked', e.target.checked)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Ghi chú - Không cho sửa ghi chú</span>
            <input type="checkbox" checked={lockSettings.notes_locked} onChange={(e) => updateLockSetting('notes_locked', e.target.checked)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Thêm mới - Khóa nút "Thêm tủ mới"</span>
            <input type="checkbox" checked={lockSettings.add_locked} onChange={(e) => updateLockSetting('add_locked', e.target.checked)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Sửa thông tin - Khóa nút "Sửa"</span>
            <input type="checkbox" checked={lockSettings.edit_locked} onChange={(e) => updateLockSetting('edit_locked', e.target.checked)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Xóa - Khóa nút "Xóa"</span>
            <input type="checkbox" checked={lockSettings.delete_locked} onChange={(e) => updateLockSetting('delete_locked', e.target.checked)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Luân chuyển - Khóa tính năng luân chuyển tủ</span>
            <input type="checkbox" checked={lockSettings.transfer_locked} onChange={(e) => updateLockSetting('transfer_locked', e.target.checked)} />
          </div>
        </div>
      </div>

      {/* Nhập danh sách Điểm trường từ Excel */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
        <h3>📤 Nhập danh sách Điểm trường từ Excel</h3>
        <p style={{ color: '#666' }}>Định dạng file: <strong>Sheet "Danh_sach_truong"</strong> với cột <code>name</code> (hoặc <code>Ten_Diem_Trung</code>). Có thể thêm <code>Ngay_Cap</code> và <code>Ghi_Chu</code> tùy chọn.</p>
        <form onSubmit={handleImportSchoolsExcel} style={{ marginTop: '12px' }}>
          <input
            type="file"
            accept=".xlsx, .xls"
            onChange={(e) => setImportFile(e.target.files[0])}
            style={{ display: 'block', margin: '10px 0' }}
          />
          <button
            type="submit"
            style={{ background: '#28a745', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            📥 Tải lên và Nhập Điểm Trường (.xlsx)
          </button>
        </form>
      </div>

      {/* Xuất dữ liệu Excel */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
        <h3>Xuất báo cáo Excel</h3>
        <p style={{ color: '#666' }}>Tải file Excel (.xlsx) chứa danh sách toàn bộ tủ lạnh và điểm trường để xem báo cáo nhanh.</p>
        <button
          onClick={handleExportExcel}
          style={{ background: '#17a2b8', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          📥 Tải xuống file Excel (.xlsx)
        </button>
      </div>

      {/* Sao lưu và Khôi phục toàn bộ (ZIP) */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
        <h3>Sao lưu & Khôi phục toàn bộ (Dữ liệu + Ảnh)</h3>
        <p style={{ color: '#666' }}>Sao lưu toàn bộ cơ sở dữ liệu SQLite và tất cả hình ảnh trong thư mục <code>uploads/</code> thành 1 file .zip duy nhất.</p>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginTop: '16px' }}>
          <button
            onClick={handleBackupZip}
            style={{ background: '#007bff', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            📦 Tải xuống File Sao Lưu (.zip)
          </button>
        </div>

        <form onSubmit={handleRestoreZip} style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '16px' }}>
          <h4>Khôi phục từ file .zip</h4>
          <input
            type="file"
            accept=".zip"
            onChange={(e) => setBackupFile(e.target.files[0])}
            style={{ display: 'block', margin: '10px 0' }}
          />
          <button
            type="submit"
            style={{ background: '#ffc107', color: '#333', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            🔄 Khôi phục dữ liệu (.zip)
          </button>
        </form>
        {message && <p style={{ color: 'green', marginTop: '10px' }}>{message}</p>}
      </div>

      {/* Cập nhật phần mềm */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
        <h3>🔄 Cập nhật phần mềm</h3>
        <p style={{ color: '#666', fontSize: '14px' }}>Kiểm tra và cài đặt các bản cập nhật mới nhất từ GitHub một cách tự động.</p>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px' }}>
          <button 
            onClick={checkAppUpdate} 
            disabled={updating}
            style={{ padding: '8px 16px', background: '#17a2b8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Kiểm tra cập nhật
          </button>
          
          {updateInfo?.hasUpdate && !updating && (
            <button 
              onClick={handleApplyUpdate} 
              style={{ padding: '8px 16px', background: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              📥 Cập nhật ngay (v{updateInfo.latestVersion})
            </button>
          )}
        </div>

        {updateMessage && (
          <div style={{ marginTop: '12px', padding: '10px', background: '#f8f9fa', borderRadius: '4px', fontSize: '14px', borderLeft: '4px solid #17a2b8' }}>
            {updateMessage}
            {updateInfo?.releaseNotes && (
              <div style={{ marginTop: '8px', whiteSpace: 'pre-line', color: '#444' }}>
                <strong>Nội dung thay đổi:</strong><br/>{updateInfo.releaseNotes}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}