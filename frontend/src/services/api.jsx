// D:\DiaCare-IA\frontend\src\services\api.js
import axios from 'axios';

// Pour Vite
const API_BASE_URL = 'http://localhost:5000/api';  // Changé ici ! En dur pour tester

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log('🌐 Appel API:', config.method.toUpperCase(), config.url);
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;