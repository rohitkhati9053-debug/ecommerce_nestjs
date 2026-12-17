export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ApiError';
  }
}

async function apiFetch(input: string, init?: RequestInit) {
  try {
    return await fetch(input, init);
  } catch (error) {
    throw new ApiError(
      0,
      'The store service is temporarily unavailable. Please try again in a moment.',
      { cause: error },
    );
  }
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await apiFetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
    cache: init.cache ?? 'no-store',
  });
  if (response.status === 401 && retry && path !== '/auth/refresh') {
    const refreshed = await apiFetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshed.ok) return api<T>(path, init, false);
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login'))
      window.location.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }
  const data = (await response.json().catch(() => ({}))) as { message?: string | string[] } & T;
  if (!response.ok)
    throw new ApiError(
      response.status,
      Array.isArray(data.message) ? data.message.join(', ') : (data.message ?? 'Request failed'),
    );
  return data;
}

export async function publicApi<T>(path: string): Promise<T> {
  const response = await apiFetch(`${API_URL}${path}`, {
    cache: 'no-store',
    credentials: 'include',
  });
  if (!response.ok) throw new ApiError(response.status, 'Unable to load data');
  return response.json() as Promise<T>;
}
