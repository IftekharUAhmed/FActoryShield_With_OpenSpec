import axios, { AxiosError, type AxiosInstance } from 'axios';
import { useAppStore } from '@/store';
import { env } from './env';

/**
 * Single Axios instance with JWT injection and 401 → redirect.
 *
 * The baseURL defaults to the Vite dev-server proxy (`/api`) so the browser
 * hits the .NET API at http://localhost:5137/api/v1 without CORS pain in dev.
 */
export const http: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 20_000,
});

http.interceptors.request.use((config) => {
  const token = useAppStore.getState().auth.token;
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const isLoginRequest =
      typeof error.config?.url === 'string' &&
      error.config.url.endsWith('/auth/demo-login');

    // 401 on the login call is *expected* when credentials are wrong — let the
    // Login component render the error instead of bouncing the user away.
    if (error.response?.status === 401 && !isLoginRequest) {
      useAppStore.getState().auth.logout();
      // Hard redirect so any cached components unmount.
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);