import { env } from './env';
import type { ApiErrorPayload, AuthResponse, FileCategory, FileMetadata } from './types';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';

export class ApiError extends Error {
  readonly statusCode: number;
  readonly error: string;
  readonly code?: string;
  readonly rawMessage: string | string[];

  constructor(payload: ApiErrorPayload) {
    const formatted = Array.isArray(payload.message)
      ? payload.message.join(' ')
      : payload.message || 'Erro inesperado na comunicação com o servidor.';
    super(formatted);
    this.name = 'ApiError';
    this.statusCode = payload.statusCode;
    this.error = payload.error;
    this.code = payload.code;
    this.rawMessage = payload.message;
  }

  get isVersionConflict(): boolean {
    return this.statusCode === 409 && this.code === 'VERSION_CONFLICT';
  }

  get isUnauthorized(): boolean {
    return this.statusCode === 401;
  }

  get isForbidden(): boolean {
    return this.statusCode === 403;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
  skipRefresh?: boolean;
  signal?: AbortSignal;
}

// Fila única (single-flight) de refresh para evitar rotação concorrente do mesmo refreshToken
let activeRefreshPromise: Promise<string | null> | null = null;

async function performTokenRefresh(): Promise<string | null> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  const { refreshToken, setSession, clearSession } = useAuthStore.getState();
  if (!refreshToken) {
    clearSession(true);
    return null;
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await fetch(`${env.apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        clearSession(true);
        notify({
          variant: 'warning',
          title: 'Sessão expirada',
          description: 'Faça login novamente para continuar.',
        });
        return null;
      }

      const data = (await response.json()) as AuthResponse;
      setSession(data);
      return data.accessToken;
    } catch {
      clearSession(true);
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = env.apiUrl.startsWith('/')
    ? `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'}${env.apiUrl}`
    : env.apiUrl;
  const url = new URL(`${base}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return env.apiUrl.startsWith('/') ? `${url.pathname}${url.search}` : url.toString();
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const json = (await response.json()) as Partial<ApiErrorPayload>;
    return new ApiError({
      statusCode: json.statusCode ?? response.status,
      error: json.error ?? response.statusText,
      message: json.message ?? 'Não foi possível concluir a operação.',
      code: json.code,
      timestamp: json.timestamp,
      path: json.path,
    });
  } catch {
    return new ApiError({
      statusCode: response.status,
      error: response.statusText || 'Error',
      message: 'Não foi possível interpretar a resposta do servidor.',
    });
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, skipAuth = false, skipRefresh = false, signal } = options;

  const execute = async (tokenOverride?: string | null): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (!skipAuth) {
      const token = tokenOverride ?? useAuthStore.getState().accessToken;
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    return fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  };

  let response = await execute();

  if (response.status === 401 && !skipAuth && !skipRefresh) {
    const newAccessToken = await performTokenRefresh();
    if (newAccessToken) {
      response = await execute(newAccessToken);
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function apiUploadFile(params: {
  file: File;
  category: FileCategory;
  projectId?: string;
  worldId?: string;
}): Promise<FileMetadata> {
  const execute = async (tokenOverride?: string | null): Promise<Response> => {
    const formData = new FormData();
    formData.append('file', params.file);

    const headers: Record<string, string> = {};
    const token = tokenOverride ?? useAuthStore.getState().accessToken;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(
      buildUrl('/files/upload', {
        category: params.category,
        projectId: params.projectId,
        worldId: params.worldId,
      }),
      {
        method: 'POST',
        headers,
        body: formData,
      },
    );
  };

  let response = await execute();
  if (response.status === 401) {
    const newAccessToken = await performTokenRefresh();
    if (newAccessToken) {
      response = await execute(newAccessToken);
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as FileMetadata;
}

export const api = {
  get: <T>(path: string, query?: RequestOptions['query'], signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'GET', query, signal }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'method'>) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
  uploadFile: apiUploadFile,
};
