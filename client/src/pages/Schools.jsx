import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function Schools({ lockSettings }) {
  const [schools, setSchools] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingSchool, setEditingSchool] = useState(null);

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [filterCount, setFilterCount] = useState('');

  const loadSchools = async () => {
    try {
      const data = await api.getSchools();
      setSchools(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSchools();
  }, []);

  const openAddModal = () => {
    if (lockSettings.add_locked) {
      alert('Thêm điểm trường đang bị khóa bởi Quản trị viên!');
      return;
    }
    setEditingSchool(null);
    setName('');
    setNotes('');
    setShowModal(true);
  };

  const openEditModal = (s) => {
    if (lockSettings.edit_locked) {
      alert('Sửa điểm trường đang bị khóa bởi Quản trị viên!');
      return;
    }
    setEditingSchool(s);
    setName(s.name);
    setNotes(s.notes || '');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingSchool) {
      await api.updateSchool(editingSchool.id, { name, notes });
    } else {
      await api.addSchool({ name, notes });
    }
    setShowModal(false);
    loadSchools();
  };

  const handleDelete = async (id) => {
    if (lockSettings.delete_locked) {
      alert('Xóa điểm trường đang bị khóa bởi Quản trị viên!');
      return;
    }
    if (window.confirm('Xóa điểm trường này sẽ đưa các tủ thuộc trường về lại Kho tổng. Bạn có chắc chắn muốn xóa?')) {
      await api.deleteSchool(id);
      loadSchools();
    }
  };

  // Lọc dữ liệu
  const filteredSchools = schools.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
                        (s.notes && s.notes.toLowerCase().includes(search.toLowerCase()));
    let matchCount = true;
    if (filterCount) {
      if (filterCount === 'none') {
        matchCount = s.total_fridges === 0;
      } else {
        matchCount = s.total_fridges === parseInt(filterCount, 10);
      }
    }
    return matchSearch && matchCount;
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2>Danh sách Điểm trường</h2>
        {!lockSettings.add_locked && (
          <button 
            onClick={openAddModal}
            style={{ background: '#28a745', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            + Thêm điểm trường
          </button>
        )}
      </div>

      {/* Thanh tìm kiếm & lọc */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <input 
          type="text" 
          placeholder="Tìm theo tên, ghi chú..." 
          value={search} 
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid #ccc', flex: 1, minWidth: '200px' }}
        />
        <select value={filterCount} onChange={(e) => setFilterCount(e.target.value)} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
          <option value="">-- Tất cả --</option>
          <option value="none">Chưa có tủ</option>
          {[1, 2, 3, 4].map(count => (
            <option key={count} value={count}>
              {`Có ${count} tủ`}
            </option>
          ))}
        </select>
      </div>

      <div style={{ overflowX: 'auto', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
              <th style={{ padding: '12px' }}>Tên điểm trường</th>
              <th style={{ padding: '12px' }}>Số lượng tủ đang quản lý</th>
              <th style={{ padding: '12px' }}>Ghi chú</th>
              <th style={{ padding: '12px' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredSchools.length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '24px', color: '#888' }}>Không tìm thấy điểm trường nào</td></tr>
            ) : (
              filteredSchools.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>{s.name}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ background: '#e9ecef', padding: '4px 8px', borderRadius: '12px', fontWeight: 'bold' }}>
                      {s.total_fridges} tủ
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>{s.notes}</td>
                  <td style={{ padding: '12px' }}>
                    {!lockSettings.edit_locked && (
                      <>
                        <button onClick={() => openEditModal(s)} style={{ marginRight: '6px', padding: '4px 8px', background: '#ffc107', color: '#333', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Sửa</button>
                      </>
                    )}
                    {!lockSettings.delete_locked && (
                      <>
                        <button onClick={() => handleDelete(s.id)} style={{ padding: '4px 8px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Xóa</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '450px' }}>
            <h3>{editingSchool ? 'Sửa điểm trường' : 'Thêm điểm trường mới'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Tên điểm trường (*)</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                  placeholder="VD: Trường Mầm Non A"
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Ghi chú</label>
                <textarea 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  rows="3" 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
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
    </div>
  );
}