import { API_BASE_URL } from '../config';
import type {
  ApiErrorBody,
  AuthSuccess,
  MessageResponse,
  MeResponse,
  ProfileInput,
  ProfileResponse,
  SelectResponse,
  SelectedTasksResponse,
  TaskCategory,
} from './types';

/**
 * Error thrown for any non-2xx response or network failure.
 * `status === 0` means the request never reached the server.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      {},
      'Could not reach the server. Check your connection and that the API is running.',
    );
  }

  const raw = await response.text();
  let data: unknown;
  if (raw.length > 0) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = undefined;
    }
  }

  if (!response.ok) {
    const errBody: ApiErrorBody =
      data && typeof data === 'object' ? (data as ApiErrorBody) : {};
    const message = errBody.error ?? `Request failed (${response.status}).`;
    throw new ApiError(response.status, errBody, message);
  }

  return data as T;
}

/** Centralized, typed API surface. Every call returns parsed JSON or throws ApiError. */
export const api = {
  register: (email: string, password: string) =>
    apiRequest<MessageResponse>('/auth/register', {
      method: 'POST',
      body: { email, password },
    }),

  verify: (email: string, code: string) =>
    apiRequest<AuthSuccess>('/auth/verify', {
      method: 'POST',
      body: { email, code },
    }),

  resend: (email: string) =>
    apiRequest<MessageResponse>('/auth/resend', {
      method: 'POST',
      body: { email },
    }),

  login: (email: string, password: string) =>
    apiRequest<AuthSuccess>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  me: (token: string) => apiRequest<MeResponse>('/me', { token }),

  saveProfile: (token: string, profile: ProfileInput) =>
    apiRequest<ProfileResponse>('/profile', {
      method: 'POST',
      body: profile,
      token,
    }),

  getTasks: (token: string) => apiRequest<TaskCategory[]>('/tasks', { token }),

  selectTasks: (token: string, taskIds: number[]) =>
    apiRequest<SelectResponse>('/tasks/select', {
      method: 'POST',
      body: { taskIds },
      token,
    }),

  getSelectedTasks: (token: string) =>
    apiRequest<SelectedTasksResponse>('/tasks/selected', { token }),
};
