import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function Stats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getStats()
      .then(res => {
        // Đảm bảo tất cả các trường mảng đều là array
        const safeStats = {
          ...res,
          byType: Array.isArray(res.byType) ? res.byType : [],
          schools: Array.isArray(res.schools) ? res.schools : []
        };
        setStats(safeStats);
        setLoading(false);
      })
      .catch(err => {
        console.error('Lỗi tải thống kê:', err);
        setError(err.message || 'Không thể tải dữ liệu');
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Đang tải thống kê...</div>;
  if (error) return <div style={{ color: 'red' }}>Lỗi: {error}</div>;

  return (
    <div>
      <h2>Thống kê tổng quan</h2>
      
      {/* Thẻ tổng quan */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', margin: '20px 0' }}>
        <div style={{ background: '#007bff', color: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <h4 style={{ margin: '0 0 8px 0', fontSize: '16px' }}>Tổng số Tủ lạnh</h4>
          <span style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.totalFridges || 0}</span>
        </div>
        
        {Array.isArray(stats?.byType) && stats.byType.map((t, idx) => (
          <div key={idx} style={{ background: '#28a745', color: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '16px' }}>Tủ loại: {t.type || 'Chưa có loại'}</h4>
            <span style={{ fontSize: '32px', fontWeight: 'bold' }}>{t.count || 0}</span>
          </div>
        ))}
      </div>

      {/* Phân bố tủ theo trường */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginTop: '24px' }}>
        <h3>Phân bố số lượng tủ tại các điểm trường</h3>
        <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <li style={{ background: '#f8f9fa', padding: '16px', borderRadius: '6px', borderLeft: '4px solid #007bff' }}>
            <strong>Điểm trường có 1 tủ:</strong> <span style={{ float: 'right', fontSize: '18px', fontWeight: 'bold' }}>{stats.schoolDistribution?.count1 || 0}</span>
          </li>
          <li style={{ background: '#f8f9fa', padding: '16px', borderRadius: '6px', borderLeft: '4px solid #28a745' }}>
            <strong>Điểm trường có 2 tủ:</strong> <span style={{ float: 'right', fontSize: '18px', fontWeight: 'bold' }}>{stats.schoolDistribution?.count2 || 0}</span>
          </li>
          <li style={{ background: '#f8f9fa', padding: '16px', borderRadius: '6px', borderLeft: '4px solid #ffc107' }}>
            <strong>Điểm trường có 3 tủ:</strong> <span style={{ float: 'right', fontSize: '18px', fontWeight: 'bold' }}>{stats.schoolDistribution?.count3 || 0}</span>
          </li>
          <li style={{ background: '#f8f9fa', padding: '16px', borderRadius: '6px', borderLeft: '4px solid #dc3545' }}>
            <strong>Điểm trường có từ 4 tủ trở lên:</strong> <span style={{ float: 'right', fontSize: '18px', fontWeight: 'bold' }}>{stats.schoolDistribution?.count4Plus || 0}</span>
          </li>
          <li style={{ background: '#f8f9fa', padding: '16px', borderRadius: '6px', borderLeft: '4px solid #6c757d' }}>
            <strong>Điểm trường chưa có tủ:</strong> <span style={{ float: 'right', fontSize: '18px', fontWeight: 'bold' }}>{stats.schoolDistribution?.unassignedSchools || 0}</span>
          </li>
        </ul>
      </div>

      {/* Bảng chi tiết trường & số tủ */}
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginTop: '24px' }}>
        <h3>Chi tiết số lượng tủ theo từng điểm trường</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '12px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
              <th style={{ padding: '10px' }}>Tên điểm trường</th>
              <th style={{ padding: '10px' }}>Số lượng tủ</th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(stats?.schools) && stats.schools.map(s => (
              <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '10px' }}>{s.name}</td>
                <td style={{ padding: '10px', fontWeight: 'bold' }}>{s.fridge_count} tủ</td>
              </tr>
            ))}
            {(!Array.isArray(stats?.schools) || stats.schools.length === 0) && (
              <tr><td colSpan="2" style={{ textAlign: 'center', padding: '24px', color: '#888' }}>Chưa có dữ liệu</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}