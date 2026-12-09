import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  isNetworkOrGatewayError,
  reportNetworkError,
  reportNetworkRecovery,
} from '../utils/networkStatus';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  retried?: boolean;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.REACT_APP_API_URL ||
  'http://localhost:5000/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.set('authorization', `Bearer ${token}`);
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => {
    reportNetworkRecovery();
    if (response.data?.accessToken) {
      localStorage.setItem('token', response.data.accessToken);
    }
    return response;
  },
  async (error: AxiosError) => {
    if (isNetworkOrGatewayError(error)) {
      reportNetworkError();
      return Promise.reject(error);
    }

    reportNetworkRecovery();
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const url = originalRequest?.url || '';
    const isAuthEndpoint =
      url.includes('auth/login') ||
      url.includes('auth/register') ||
      url.includes('auth/refresh') ||
      url.includes('auth/logout');

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest.retried &&
      !isAuthEndpoint
    ) {
      originalRequest.retried = true;
      try {
        const refreshResponse = await axios.post<{ accessToken: string }>(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        const newToken = refreshResponse.data.accessToken;
        if (newToken) {
          localStorage.setItem('token', newToken);
          originalRequest.headers.set('authorization', `Bearer ${newToken}`);
          return axiosInstance(originalRequest);
        }
      } catch (refreshErr) {
        console.error('Error >> ', error);

        if (refreshErr instanceof AxiosError && isNetworkOrGatewayError(refreshErr)) {
          reportNetworkError();
        } else {
          localStorage.removeItem('token');
        }
      }
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
