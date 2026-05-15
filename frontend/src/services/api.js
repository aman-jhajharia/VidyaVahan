/**
 * VidyaVahan — API Service Layer
 * Centralized Axios instance with JWT interceptor
 * 
 * In DEVELOPMENT: Vite proxy handles '/api' → localhost:5000
 * In PRODUCTION:  VITE_API_URL points to the Render backend URL
 */
import axios from 'axios';

// In production (Vercel), use the full backend URL from env
// In development, use '/api' which Vite proxies to localhost:5000
const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vidyavahan_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401 (expired token)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('vidyavahan_token');
      localStorage.removeItem('vidyavahan_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============ Auth APIs ============
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// ============ Upload APIs ============
export const uploadAPI = {
  uploadCSV: (formData) =>
    api.post('/upload/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getHistory: (page = 1, limit = 10) =>
    api.get(`/upload/history?page=${page}&limit=${limit}`),
};

// ============ Analytics APIs ============
export const analyticsAPI = {
  getSummary: (params) => api.get('/analytics/summary', { params }),
  getDistrict: (params) => api.get('/analytics/district', { params }),
  getGender: (params) => api.get('/analytics/gender', { params }),
  getGrades: (params) => api.get('/analytics/grades', { params }),
  getDropoutBuckets: (params) => api.get('/analytics/dropout-buckets', { params }),
  getBlockRanking: (params) => api.get('/analytics/block-ranking', { params }),
  getFacetAnalysis: (params) => api.get('/analytics/facet-analysis', { params }),
  getFilters: () => api.get('/analytics/filters'),
};

export default api;
