// Axios set up once: adds the login token to every request.
import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

export const getToken = () => localStorage.getItem('token');
export const setToken = (token) => (token ? localStorage.setItem('token', token) : localStorage.removeItem('token'));

api.interceptors.request.use((config) => {
  if (getToken()) config.headers.Authorization = `Bearer ${getToken()}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Login expired: go back to the login page
    if (error.response?.status === 401 && getToken()) {
      setToken(null);
      window.location.assign('/login');
    }
    return Promise.reject(new Error(error.response?.data?.error || 'Cannot reach the server'));
  }
);
