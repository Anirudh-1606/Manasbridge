import type { ApiResponse } from '@manasbridge/shared';
import { getAuthToken, setAuthToken, clearAll } from './storage';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { method = 'GET', body, headers = {}, skipAuth = false } = options;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (!skipAuth) {
    const token = await getAuthToken();
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && !skipAuth) {
    await clearAll();
    throw new Error('SESSION_EXPIRED');
  }

  const data = (await response.json()) as ApiResponse<T>;
  return data;
}

export async function get<T>(path: string): Promise<ApiResponse<T>> {
  return request<T>(path);
}

export async function post<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  return request<T>(path, { method: 'POST', body });
}

export async function put<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  return request<T>(path, { method: 'PUT', body });
}

export async function del<T>(path: string): Promise<ApiResponse<T>> {
  return request<T>(path, { method: 'DELETE' });
}

export async function verifyOtp(firebaseIdToken: string): Promise<ApiResponse<{ access_token: string }>> {
  const result = await request<{ access_token: string }>('/auth/verify-otp', {
    method: 'POST',
    body: { firebase_id_token: firebaseIdToken },
    skipAuth: true,
  });

  if (result.success && result.data) {
    await setAuthToken(result.data.access_token);
  }

  return result;
}
