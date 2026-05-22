import type { ApiErrors, GroomRequest, User } from './types';

const API_URL = import.meta.env.VITE_API_URL || '';

export interface AuthResponse {
  user: User;
  token: string;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.message || data?.errors?.common || 'Ошибка сервера';
    const error = new Error(message) as Error & { errors?: ApiErrors };
    error.errors = data?.errors || { common: message };
    throw error;
  }
  return data as T;
}

export const api = {
  async register(payload: {
    fio: string;
    login: string;
    email: string;
    password: string;
    password2: string;
    agree: boolean;
  }) {
    const res = await fetch(`${API_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseResponse<AuthResponse>(res);
  },

  async login(payload: { login: string; password: string }) {
    const res = await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseResponse<AuthResponse>(res);
  },

  async completed() {
    const res = await fetch(`${API_URL}/api/completed`);
    return parseResponse<GroomRequest[]>(res);
  },

  async myRequests(token: string) {
    const res = await fetch(`${API_URL}/api/requests/my`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return parseResponse<GroomRequest[]>(res);
  },

  async createRequest(token: string, formData: FormData) {
    const res = await fetch(`${API_URL}/api/requests`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });
    return parseResponse<GroomRequest>(res);
  },

  async deleteRequest(token: string, id: number) {
    const res = await fetch(`${API_URL}/api/requests/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    return parseResponse<{ ok: boolean }>(res);
  },

  async adminRequests(token: string) {
    const res = await fetch(`${API_URL}/api/admin/requests`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return parseResponse<GroomRequest[]>(res);
  },

  async changeStatus(token: string, id: number, formData: FormData) {
    const res = await fetch(`${API_URL}/api/admin/requests/${id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });
    return parseResponse<GroomRequest>(res);
  }
};
