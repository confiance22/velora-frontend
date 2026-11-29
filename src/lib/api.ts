import axios, { AxiosError } from 'axios';
import type { ApiErrorShape } from '../types';

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://velora-backend.fly.dev/api'
  : 'http://localhost:8080/api';

export const API_URL = import.meta.env.VITE_API_URL || DEFAULT_API_URL;

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('velora_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorShape | string>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('velora_token');
      localStorage.removeItem('velora_user');
      window.dispatchEvent(new CustomEvent('velora:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data && typeof data === 'object' && 'message' in data) return data.message;
    if (typeof data === 'string' && data) return data;
    return error.message;
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
