import axios from 'axios';

const DEFAULT_RENDER_BACKEND = 'https://campusdesk-backend-tmrw.onrender.com';

const resolveBaseURL = () => {
  const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (rawApiUrl) {
    return rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;
  }

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    const isSameBackendHost = host === 'campusdesk-backend-tmrw.onrender.com';
    if (isLocal || isSameBackendHost) {
      return '/api';
    }
    return `${DEFAULT_RENDER_BACKEND}/api`;
  }

  return '/api';
};

const api = axios.create({
  baseURL: resolveBaseURL(),
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor to attach Authorization header if token exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('thapar_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
