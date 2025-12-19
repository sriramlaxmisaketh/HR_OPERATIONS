import axios from 'axios';

const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile')
};

// Data API
export const dataAPI = {
  getBranches: () => api.get('/branches'),
  getInstitutes: () => api.get('/institutes')
};

// Employee Management API (HR only)
export const employeeAPI = {
  create: (data) => api.post('/employees/create', data),
  getAll: () => api.get('/employees'),
  getById: (id) => api.get(`/employees/${id}`),
  delete: (id) => api.delete(`/employees/${id}`),
  getPending: () => api.get('/employees/pending'),
  verify: (id) => api.post(`/employees/${id}/verify`),
  sendComment: (id, comment) => api.post(`/employees/${id}/comment`, { comment })
};

// Profile API (Employee only)
export const profileAPI = {
  getMe: () => api.get('/profile/me'),
  update: (data) => api.put('/profile/me', data),
  submit: () => api.post('/profile/submit'),
  getComments: () => api.get('/profile/comments'),
  getUnreadCount: () => api.get('/profile/comments/unread')
};

// HR Profile API
export const hrProfileAPI = {
  getProfile: () => api.get('/hr/profile'),
  updateProfile: (data) => api.put('/hr/profile', data),
  uploadAvatar: (data) => api.post('/hr/profile/avatar', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
};

export default api;
