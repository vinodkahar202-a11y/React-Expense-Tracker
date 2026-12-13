import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { getSession, saveToken, clearToken } from '../../services/session';

const NORMALIZED_BASE_URL = String(API_BASE_URL || '').replace(/\/+$/, '');
const REFRESH_ENDPOINT = '/api/Auth/Refresh';
const AUTH_PUBLIC_ROUTES = ['api/Auth/Login', 'api/Auth/Register', 'api/Auth/Refresh'];

let sessionExpiredCallback = null;

export function setSessionExpiredHandler(callback) {
  sessionExpiredCallback = callback;
}

const apiClient = axios.create({
  baseURL: NORMALIZED_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/* =========================================================
   REQUEST INTERCEPTOR — Attach JWT only in online mode
========================================================= */

apiClient.interceptors.request.use(
  async config => {
    const session = await getSession();
    if (session.mode === 'online' && session.accessToken) {
      config.headers.Authorization = `Bearer ${session.accessToken}`;
    }
    return config;
  },
  error => Promise.reject(error),
);

/* =========================================================
   RESPONSE INTERCEPTOR — Safe 401 Refresh & Session Expiry
========================================================= */

let isRefreshing = false;
let failedQueue = [];

const flushQueue = (error, newToken = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(newToken);
  });
  failedQueue = [];
};

const isPublicAuthRequest = url => {
  const normalized = String(url || '').toLowerCase();
  return AUTH_PUBLIC_ROUTES.some(route =>
    normalized.includes(route.toLowerCase()),
  );
};

apiClient.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    if (
      !error.response ||
      error.response.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isPublicAuthRequest(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    const session = await getSession();
    if (session.mode !== 'online') {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(newToken => {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      if (!session.refreshToken) {
        throw new Error('Session expired. Please login again.');
      }

      const res = await axios.post(
        `${NORMALIZED_BASE_URL}${REFRESH_ENDPOINT}`,
        { refreshToken: session.refreshToken },
        { timeout: 10000 },
      );

      const newAccessToken = res.data?.accessToken || res.data?.token;
      const newRefreshToken = res.data?.refreshToken || session.refreshToken;

      if (!newAccessToken) {
        throw new Error('Invalid refresh response');
      }

      await saveToken(newAccessToken, newRefreshToken);
      flushQueue(null, newAccessToken);

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      flushQueue(refreshError, null);
      await clearToken();
      sessionExpiredCallback?.();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export function getErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.',
) {
  if (!error) return fallback;

  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your internet connection.';
  }

  if (!error.response) {
    return error.message || 'No internet connection. Your data is safely saved offline.';
  }

  const data = error.response.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return String(data.message);
  if (data?.title) return String(data.title);
  if (data?.error) return String(data.error);

  if (error.response.status >= 500) {
    return 'Server is temporarily unavailable. Please retry in a moment.';
  }

  return fallback;
}

export default apiClient;