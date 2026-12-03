import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import Fridges from './pages/Fridges';
import Schools from './pages/Schools';
import Stats from './pages/Stats';
import Settings from './pages/Settings';
import { api } from './services/api';
import axios from 'axios';

function NavBar({ isLocked }) {
  const location = useLocation();
  const path = location.pathname;

  const getStyle = (p) => ({
    padding: '10px 20px',
    color: path === p ? '#007bff' : '#333',
    background: path === p ? '#e9ecef' : 'transparent',
    textDecoration: 'none',
    fontWeight: 'bold',
    borderRadius: '6px'
  });

  return (
    <nav style={{ display: 'flex', gap: '12px', padding: '16px', background: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', alignItems: 'center' }}>
      <h2 style={{ margin: 0, marginRight: '20px', color: '#007bff' }}>🧊 Quản lý Tủ lạnh</h2>
      <Link to="/" style={getStyle('/')}>Danh sách Tủ</Link>
      <Link to="/schools" style={getStyle('/schools')}>Điểm trường</Link>
      <Link to="/stats" style={getStyle('/stats')}>Thống kê</Link>
      <Link to="/settings" style={getStyle('/settings')}>Cài đặt</Link>
      {isLocked && <span style={{ marginLeft: 'auto', background: '#dc3545', color: '#fff', padding: '4px 12px', borderRadius: '4px', fontSize: '14px' }}>🔒 ĐÃ KHÓA CHỈNH SỬA</span>}
    </nav>
  );
}

export default function App() {
  const [isLocked, setIsLocked] = useState(false);
  const [lockSettings, setLockSettings] = useState(null);

  useEffect(() => {
    api.getSettings().then(res => {
      if (res.locked === 'true' || res.locked === true) {
        setIsLocked(true);
      }
      if (res.lock_settings) {
        setLockSettings(res.lock_settings);
      }
    }).catch(err => console.error(err));
  }, []);

  const handleDecodeQR = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await axios.post('http://localhost:3001/api/decode-qr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success && res.data.qrCode) {
        return res.data.qrCode;
      }
    } catch (error) {
      console.error('Lỗi decode QR:', error);
    }
    return null;
  };

  return (
    <BrowserRouter>
      <div style={{ minHeight: '100vh', background: '#f4f6f9', fontFamily: 'Arial, sans-serif' }}>
        <NavBar isLocked={isLocked} />
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
          <Routes>
            <Route path="/" element={<Fridges lockSettings={lockSettings} />} />
            <Route path="/schools" element={<Schools lockSettings={lockSettings} />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/settings" element={<Settings lockSettings={lockSettings} onLockChange={(val) => setIsLocked(val)} />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
