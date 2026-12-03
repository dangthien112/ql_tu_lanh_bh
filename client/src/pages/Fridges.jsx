import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import ImageDropZone from '../components/ImageDropZone';

export default function Fridges({ isLocked }) {
  const [fridges, setFridges] = useState([]);
  const [schools, setSchools] = useState([]);
  const [types, setTypes] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [lockSettings, setLockSettings] = useState({
    qr_locked: true,
    type_locked: false,
    notes_locked: false,
    add_locked: false,
    edit_locked: false,
    delete_locked: true,
    transfer_locked: false
  });
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingFridge, setEditingFridge] = useState(null);
  
  // Form states
  const [qrCode, setQrCode] = useState('');
  const [type, setType] = useState('Inverter');
  const [issueDate, setIssueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [showSchoolSuggestions, setShowSchoolSuggestions] = useState(false);
  const [fridgePhotos, setFridgePhotos] = useState([]);
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [qrPhoto, setQrPhoto] = useState(null);
  
  // Transfer modal states
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFridge, setTransferFridge] = useState(null);
  const [transferSchoolId, setTransferSchoolId] = useState('');
  const [transferSchoolSearch, setTransferSchoolSearch] = useState('');
  const [transferDate, setTransferDate] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [showTransferSuggestions, setShowTransferSuggestions] = useState(false);
  
  // History modal
  const [historyModal, setHistoryModal] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  const [selectedFridgeName, setSelectedFridgeName] = useState('');

  const loadData = async () => {
    try {
      const [fData, sData] = await Promise.all([api.getFridges(), api.getSchools()]);
      setFridges(Array.isArray(fData) ? fData : []);
      setSchools(Array.isArray(sData) ? sData : []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu:', err);
      setFridges([]);
      setSchools([]);
    }
  };

  useEffect(() => {
    loadData();
    api.getFridgeTypes().then(res => setTypes(Array.isArray(res) ? res : [])).catch(err => {
      console.error('Lỗi tải loại tủ:', err);
      setTypes([]);
    });
    api.getSettings().then(res => {
      if (res.lock_settings) {
        setLockSettings(res.lock_settings);
      }
    }).catch(console.error);
  }, []);

  const openAddModal = () => {
    if (lockSettings.add_locked) {
      alert('Thêm tủ mới đang bị khóa bởi Quản trị viên!');
      return;
    }
    setEditingFridge(null);
    setQrCode('');
    setType('Inverter');
    setIssueDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setSchoolId('');
    setSchoolSearch('');
    setShowSchoolSuggestions(false);
    setFridgePhotos([]);
    setQrPhoto(null);
    setShowModal(true);
  };

  const openEditModal = (f) => {
    if (lockSettings.edit_locked) {
      alert('Sửa thông tin tủ đang bị khóa bởi Quản trị viên!');
      return;
    }
    setEditingFridge(f);
    setQrCode(f.qr_code);
    setType(f.type);
    setIssueDate(f.issue_date || '');
    setNotes(f.notes || '');
    setSchoolId(f.school_id || '');
    setSchoolSearch(f.school_name || '');
    setShowSchoolSuggestions(false);
    setFridgePhotos([]);
    setExistingPhotos(Array.isArray(f.photos) ? [...f.photos] : []);
    setQrPhoto(null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('qr_code', qrCode);
    formData.append('type', type);
    formData.append('issue_date', issueDate);
    formData.append('notes', notes);
    formData.append('school_id', schoolId);

    if (qrPhoto) {
      formData.append('qr_photo', qrPhoto);
    }
    fridgePhotos.forEach(file => {
      formData.append('photos', file);
    });

    if (editingFridge) {
      formData.append('existing_photos', JSON.stringify(existingPhotos.length > 0 ? existingPhotos : (editingFridge.photos || [])));
      formData.append('existing_qr_photo', editingFridge.qr_photo_path || '');
      await api.updateFridge(editingFridge.id, formData);
      alert('✅ Đã lưu sửa thông tin tủ!'); // THÊM ALERT NÀY ĐỂ DEBUG
    } else {
      await api.addFridge(formData);
    }

    setShowModal(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (lockSettings.delete_locked) {
      alert('Xóa tủ đang bị khóa bởi Quản trị viên!');
      return;
    }
    const delImg = window.confirm('Bạn có muốn xóa luôn các file ảnh liên quan đến tủ này trên ổ cứng không?');
    if (window.confirm('Bạn có chắc chắn muốn xóa tủ này?')) {
      await api.deleteFridge(id, delImg);
      loadData();
    }
  };

  const openTransferModal = (f) => {
    if (lockSettings.transfer_locked) {
      alert('Tính năng luân chuyển tủ đang bị khóa bởi Quản trị viên!');
      return;
    }
    setTransferFridge(f);
    setTransferSchoolId(f.school_id || '');
    setTransferSchoolSearch(f.school_name || '');
    setShowTransferSuggestions(false);
    setTransferDate(new Date().toISOString().split('T')[0]);
    setTransferNotes('');
    setShowTransferModal(true);
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!transferFridge) return;

    try {
      await api.transferFridge(transferFridge.id, {
        school_id: transferSchoolId,
        transfer_date: transferDate,
        notes: transferNotes
      });
      alert('✅ Luân chuyển thành công!');
      setShowTransferModal(false);
      loadData();
    } catch (error) {
      alert('❌ Lỗi khi luân chuyển: ' + (error.response?.data?.error || error.message));
    }
  };

  const viewHistory = async (f) => {
    setSelectedFridgeName(f.qr_code);
    const hist = await api.getFridgeHistory(f.id);
    setHistoryList(hist);
    setHistoryModal(true);
  };

  // Lọc dữ liệu
  const filteredFridges = fridges.filter(f => {
    const searchLower = search.toLowerCase();
    const matchSearch = f.qr_code.toLowerCase().includes(searchLower) || 
                        (f.school_name && f.school_name.toLowerCase().includes(searchLower)) ||
                        (f.notes && f.notes.toLowerCase().includes(searchLower)) ||
                        (Array.isArray(f.history_locations) && f.history_locations.some(loc => loc.toLowerCase().includes(searchLower)));
    const matchType = !filterType || f.type === filterType;

    // Lọc theo số lượng tủ tại trường (filterSchool: 'none' là chưa gán, '1', '2', '3', '4' là có đúng 1, 2, 3, 4 tủ)
    let matchSchool = true;
    if (filterSchool) {
      if (filterSchool === 'none') {
        matchSchool = !f.school_id;
      } else {
        const targetCount = parseInt(filterSchool, 10);
        // Đếm số tủ thuộc trường của tủ hiện tại
        const schoolFridgeCount = f.school_id ? fridges.filter(item => item.school_id == f.school_id).length : 0;
        matchSchool = (schoolFridgeCount === targetCount);
      }
    }

    return matchSearch && matchType && matchSchool;
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2>Danh sách Tủ lạnh</h2>
        {!isLocked && (
          <button 
            onClick={openAddModal}
            style={{ background: '#28a745', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            + Thêm tủ mới
          </button>
        )}
      </div>

      {/* Thanh tìm kiếm & lọc */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <input 
          type="text" 
          placeholder="Tìm theo mã QR, trường, ghi chú..." 
          value={search} 
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid #ccc', flex: 1, minWidth: '200px' }}
        />
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
          <option value="">-- Tất cả loại tủ --</option>
          {Array.isArray(types) && types.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
        </select>
        <select value={filterSchool} onChange={(e) => setFilterSchool(e.target.value)} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
          <option value="">-- Tất cả điểm trường --</option>
          <option value="none">Chưa gán (Kho tổng)</option>
          {[1, 2, 3, 4].map(count => (
            <option key={count} value={count}>
              {`Có ${count} tủ`}
            </option>
          ))}
        </select>
      </div>

      {/* Bảng danh sách */}
      <div style={{ overflowX: 'auto', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
              <th style={{ padding: '12px' }}>Mã QR</th>
              <th style={{ padding: '12px' }}>Loại tủ</th>
              <th style={{ padding: '12px' }}>Ngày cấp / Luân chuyển</th>
              <th style={{ padding: '12px' }}>Điểm trường</th>
              <th style={{ padding: '12px' }}>Ảnh tủ</th>
              <th style={{ padding: '12px' }}>Ghi chú</th>
              <th style={{ padding: '12px' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {(filteredFridges && filteredFridges.length === 0) ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: '#888' }}>Không tìm thấy tủ lạnh nào</td></tr>
            ) : (
              ((filteredFridges && Array.isArray(filteredFridges)) ? filteredFridges : []).map(f => (
                <tr key={f.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold', color: '#007bff' }}>{f.qr_code}</td>
                  <td style={{ padding: '12px' }}>{f.type}</td>
                  <td style={{ padding: '12px' }}>{f.last_transfer_date || f.issue_date}</td>
                  <td style={{ padding: '12px' }}>{f.school_name || <span style={{ color: '#dc3545' }}>Kho Tổng (Chưa gán)</span>}</td>
                  <td style={{ padding: '12px' }}>
                    {f.photos && Array.isArray(f.photos) && f.photos.length > 0 ? (
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {(Array.isArray(f.photos) ? f.photos : []).map((p, idx) => (
                          <a key={idx} href={`http://localhost:3001${p}`} target="_blank" rel="noreferrer">
                            <img src={`http://localhost:3001${p}`} alt="Fridge" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                          </a>
                        ))}
                      </div>
                    ) : 'Không có'}
                  </td>
                  <td style={{ padding: '12px' }}>{f.notes}</td>
                  <td style={{ padding: '12px' }}>
                    <button onClick={() => viewHistory(f)} style={{ marginRight: '6px', padding: '4px 8px', background: '#17a2b8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Lịch sử</button>
                    {!isLocked && (
                      <>
                        <button onClick={() => openTransferModal(f)} style={{ marginRight: '6px', padding: '4px 8px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Luân chuyển</button>
                        <button onClick={() => openEditModal(f)} style={{ marginRight: '6px', padding: '4px 8px', background: '#ffc107', color: '#333', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Sửa</button>
                        <button onClick={() => handleDelete(f.id)} style={{ padding: '4px 8px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Xóa</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Thêm / Sửa Tủ */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3>{editingFridge ? 'Sửa thông tin Tủ lạnh' : 'Thêm Tủ lạnh mới'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Mã QR {lockSettings.qr_locked && editingFridge && <span style={{ color: 'red', fontSize: '12px' }}>(Đã khóa)</span>}</label>
                <input 
                  type="text" 
                  id="qrCodeInput"
                  value={qrCode} 
                  onChange={(e) => setQrCode(e.target.value)} 
                  disabled={lockSettings.qr_locked && editingFridge}
                  required 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc', background: lockSettings.qr_locked && editingFridge ? '#e9ecef' : '#fff' }}
                  placeholder="Nhập hoặc quét mã QR"
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Loại tủ {lockSettings.type_locked && <span style={{ color: 'red', fontSize: '12px' }}>(Đã khóa)</span>}</label>
                <select 
                  value={type} 
                  onChange={(e) => setType(e.target.value)} 
                  disabled={lockSettings.type_locked}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc', background: lockSettings.type_locked ? '#e9ecef' : '#fff' }}
                >
                  {Array.isArray(types) && types.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Ngày cấp</label>
                <input 
                  type="date" 
                  value={issueDate} 
                  onChange={(e) => setIssueDate(e.target.value)} 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                />
              </div>

              <div style={{ marginBottom: '12px', position: 'relative' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Điểm trường</label>
                
                {/* Trường tìm kiếm autocomplete */}
                <input 
                  type="text" 
                  id="schoolSearchInput"
                  value={schoolSearch} 
                  onChange={(e) => { setSchoolSearch(e.target.value); setShowSchoolSuggestions(true); }}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                  placeholder="Nhập tên hoặc mã trường..."
                  onFocus={() => setShowSchoolSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSchoolSuggestions(false), 200)}
                />
                
                {/* Hiển thị danh sách gợi ý */}
                {schoolSearch.length > 0 && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #ddd', borderRadius: '4px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', zIndex: 100, maxHeight: '200px', overflowY: 'auto' }}>
                    {(Array.isArray(schools) ? schools : [])
                      .filter(s => s.name.toLowerCase().includes(schoolSearch.toLowerCase()) || String(s.id) === schoolSearch)
                      .map(s => (
                        <div 
                          key={s.id} 
                          onMouseDown={() => { setSchoolId(String(s.id)); setSchoolSearch(s.name); }}
                          style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #f0f0f0', fontSize: '14px' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#f8f9fa'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          {s.name}
                        </div>
                      ))}
                      {(Array.isArray(schools) ? schools : []).length > 0 && (Array.isArray(schools) ? schools : []).filter(s => s.name.toLowerCase().includes(schoolSearch.toLowerCase()) || String(s.id) === schoolSearch).length === 0 && schoolSearch.length > 0 && (
                        <div 
                          onMouseDown={async () => {
                            try {
                              const res = await api.addSchool({ name: schoolSearch });
                              const newSchoolId = res.id;
                              // Tải lại danh sách trường
                              const sData = await api.getSchools();
                              setSchools(Array.isArray(sData) ? sData : []);
                              setSchoolId(String(newSchoolId));
                              setSchoolSearch(schoolSearch);
                              alert(`✅ Đã tạo mới điểm trường "${schoolSearch}" thành công!`);
                            } catch (err) {
                              alert('Lỗi tạo điểm trường: ' + (err.response?.data?.error || err.message));
                            }
                          }}
                          style={{ padding: '10px 12px', cursor: 'pointer', background: '#e2f0d9', color: '#274e13', fontWeight: 'bold', borderBottom: '1px solid #f0f0f0', fontSize: '14px' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#d9ead3'}
                          onMouseLeave={(e) => e.currentTarget.style.background = '#e2f0d9'}
                        >
                          ➕ Thêm điểm trường mới: "{schoolSearch}"
                        </div>
                      )}
                      {(Array.isArray(schools) ? schools : []).length === 0 && (
                        <div style={{ padding: '8px 12px', cursor: 'default', color: '#888', fontSize: '14px' }}>Chưa có điểm trường nào</div>
                      )}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Ảnh Mã QR (Tự động đọc mã QR khi thả ảnh)</label>
                <ImageDropZone 
                  label="Thả ảnh chứa mã QR vào đây" 
                  scanQr={true}
                  onImageSelected={(file) => setQrPhoto(file)}
                  onQRCodeDetected={(code) => {
                    setQrCode(code);
                    alert(`✅ Đã tự động đọc mã QR từ ảnh: ${code}`);
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Ảnh Tủ Lạnh (Có thể chọn nhiều)</label>
                
                {editingFridge && (
                  <div style={{ marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {existingPhotos.map((p, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f8f9fa', padding: '6px 10px', borderRadius: '4px' }}>
                        <a href={`http://localhost:3001${p}`} target="_blank" rel="noreferrer">
                          <img src={`http://localhost:3001${p}`} alt="Ảnh tồn tại" style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }} />
                        </a>
                        <span style={{ flex: 1, fontSize: '12px', color: '#555', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.split('/').pop()}</span>
                        <button 
                          type="button" 
                          onClick={() => setExistingPhotos(prev => prev.filter((_, i) => i !== idx))} 
                          style={{ padding: '4px 8px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                          title="Xóa ảnh này khi lưu"
                        >
                          Xóa
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <ImageDropZone 
                  label="Thả ảnh tủ lạnh vào đây (ảnh mới)" 
                  scanQr={false}
                  onImageSelected={(file) => setFridgePhotos(prev => [...prev, file])}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Ghi chú {lockSettings.notes_locked && <span style={{ color: 'red', fontSize: '12px' }}>(Đã khóa)</span>}</label>
                <textarea 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  disabled={lockSettings.notes_locked}
                  rows="3" 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc', background: lockSettings.notes_locked ? '#e9ecef' : '#fff' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ padding: '8px 16px', background: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ padding: '8px 16px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Lưu</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Luân chuyển tủ */}
      {showTransferModal && transferFridge && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '500px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
            <h3>🔄 Luân chuyển tủ: {transferFridge.qr_code}</h3>
            <form onSubmit={handleTransferSubmit}>
              <div style={{ marginBottom: '12px', padding: '12px', background: '#f8f9fa', borderRadius: '4px' }}>
                <strong>Vị trí hiện tại:</strong> {transferFridge.school_name || 'Kho Tổng (Chưa gán)'}
              </div>

              <div style={{ marginBottom: '12px', position: 'relative' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Điểm trường nhận *</label>
                
                {/* Trường tìm kiếm autocomplete */}
                <input 
                  type="text" 
                  id="transferSchoolSearchInput"
                  value={transferSchoolSearch || ''} 
                  onChange={(e) => { setTransferSchoolSearch(e.target.value); setShowTransferSuggestions(true); }}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                  placeholder="Nhập tên hoặc mã điểm trường..."
                  onFocus={() => setShowTransferSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowTransferSuggestions(false), 200)}
                />
                
                {/* Hiển thị danh sách gợi ý */}
                {transferSchoolSearch.length > 0 && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #ddd', borderRadius: '4px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', zIndex: 100, maxHeight: '200px', overflowY: 'auto' }}>
                    {(Array.isArray(schools) ? schools : [])
                      .filter(s => s.name.toLowerCase().includes(transferSchoolSearch.toLowerCase()) || String(s.id) === transferSchoolSearch)
                      .map(s => (
                        <div 
                          key={s.id} 
                          onMouseDown={() => {
                            setTransferSchoolId(String(s.id));
                            setTransferSchoolSearch(s.name);
                          }}
                          style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #f0f0f0', fontSize: '14px' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#f8f9fa'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          {s.name}
                        </div>
                      ))}
                      {(Array.isArray(schools) ? schools : []).length > 0 && (Array.isArray(schools) ? schools : []).filter(s => s.name.toLowerCase().includes(transferSchoolSearch.toLowerCase()) || String(s.id) === transferSchoolSearch).length === 0 && transferSchoolSearch.length > 0 && (
                        <div 
                          onMouseDown={async () => {
                            try {
                              const res = await api.addSchool({ name: transferSchoolSearch });
                              const newSchoolId = res.id;
                              const sData = await api.getSchools();
                              setSchools(Array.isArray(sData) ? sData : []);
                              setTransferSchoolId(String(newSchoolId));
                              setTransferSchoolSearch(transferSchoolSearch);
                              alert(`✅ Đã tạo mới điểm trường "${transferSchoolSearch}" thành công!`);
                            } catch (err) {
                              alert('Lỗi tạo điểm trường: ' + (err.response?.data?.error || err.message));
                            }
                          }}
                          style={{ padding: '10px 12px', cursor: 'pointer', background: '#e2f0d9', color: '#274e13', fontWeight: 'bold', borderBottom: '1px solid #f0f0f0', fontSize: '14px' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#d9ead3'}
                          onMouseLeave={(e) => e.currentTarget.style.background = '#e2f0d9'}
                        >
                          ➕ Thêm điểm trường mới: "{transferSchoolSearch}"
                        </div>
                      )}
                      {(Array.isArray(schools) ? schools : []).length === 0 && (
                        <div style={{ padding: '8px 12px', cursor: 'default', color: '#888', fontSize: '14px' }}>Chưa có điểm trường nào</div>
                      )}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Ngày luân chuyển</label>
                <input 
                  type="date" 
                  value={transferDate} 
                  onChange={(e) => setTransferDate(e.target.value)} 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Ghi chú</label>
                <textarea 
                  value={transferNotes} 
                  onChange={(e) => setTransferNotes(e.target.value)} 
                  rows="3" 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                  placeholder="Ghi chú về lý do luân chuyển (tùy chọn)"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setShowTransferModal(false)} style={{ padding: '8px 16px', background: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ padding: '8px 16px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Xác nhận luân chuyển</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Lịch sử luân chuyển */}
      {historyModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3>📋 Lịch sử luân chuyển tủ: {selectedFridgeName}</h3>
            {historyList.length === 0 ? (
              <p style={{ color: '#888', margin: '16px 0' }}>Chưa có lịch sử luân chuyển nào.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '12px' }}>
                <thead>
                  <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                    <th style={{ padding: '8px' }}>Thời gian</th>
                    <th style={{ padding: '8px' }}>Từ vị trí</th>
                    <th style={{ padding: '8px' }}>Đến vị trí</th>
                    <th style={{ padding: '8px' }}>Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(historyList) ? historyList : []).map(h => (
                    <tr key={h.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '8px' }}>{h.transfer_date}</td>
                      <td style={{ padding: '8px' }}>{h.from_location}</td>
                      <td style={{ padding: '8px' }}>{h.to_location}</td>
                      <td style={{ padding: '8px' }}>{h.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div style={{ textAlign: 'right', marginTop: '16px' }}>
              <button onClick={() => setHistoryModal(false)} style={{ padding: '8px 16px', background: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
