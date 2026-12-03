import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

export const api = {
  // Fridges
  getFridges: () => axios.get(`${API_BASE}/fridges`).then(res => res.data),
  addFridge: (formData, settings) => axios.post(`${API_BASE}/fridges`, formData, {
    headers: { 'Content-Type': 'multipart/form-data', 'x-settings': JSON.stringify(settings || {}) }
  }).then(res => res.data),
  updateFridge: (id, formData, settings) => axios.put(`${API_BASE}/fridges/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data', 'x-settings': JSON.stringify(settings || {}) }
  }).then(res => res.data),
  deleteFridge: (id, deleteImages = false, settings) => axios.delete(`${API_BASE}/fridges/${id}?deleteImages=${deleteImages}`, {
    headers: { 'x-settings': JSON.stringify(settings || {}) }
  }).then(res => res.data),
  getFridgeHistory: (id) => axios.get(`${API_BASE}/fridges/${id}/history`).then(res => res.data),
  transferFridge: (id, data, settings) => axios.post(`${API_BASE}/fridges/${id}/transfer`, data, {
    headers: { 'x-settings': JSON.stringify(settings || {}) }
  }).then(res => res.data),

  // Schools
  getSchools: () => axios.get(`${API_BASE}/schools`).then(res => res.data),
  addSchool: (data) => axios.post(`${API_BASE}/schools`, data).then(res => res.data),
  updateSchool: (id, data) => axios.put(`${API_BASE}/schools/${id}`, data).then(res => res.data),
  deleteSchool: (id) => axios.delete(`${API_BASE}/schools/${id}`).then(res => res.data),

  // Stats
  getStats: () => axios.get(`${API_BASE}/stats`).then(res => res.data),

  // Settings
  getSettings: () => axios.get(`${API_BASE}/settings`).then(res => res.data),
  updateSetting: (key, value) => axios.post(`${API_BASE}/settings`, { key, value }).then(res => res.data),

  // Fridge Types
  getFridgeTypes: () => axios.get(`${API_BASE}/fridge-types`).then(res => res.data),
  addFridgeType: (data) => axios.post(`${API_BASE}/fridge-types`, data).then(res => res.data),
  updateFridgeType: (id, data) => axios.put(`${API_BASE}/fridge-types/${id}`, data).then(res => res.data),
  deleteFridgeType: (id) => axios.delete(`${API_BASE}/fridge-types/${id}`).then(res => res.data),

  // Schools Import
  importSchoolsExcel: (formData) => axios.post(`${API_BASE}/backup/import-excel`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(res => res.data),

  // Update
  checkForUpdate: () => axios.get(`${API_BASE}/update/check`).then(res => res.data),
  applyUpdate: (downloadUrl) => axios.post(`${API_BASE}/update/apply`, { downloadUrl }).then(res => res.data),
};
