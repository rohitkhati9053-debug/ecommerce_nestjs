import 'server-only';

import { cookies } from 'next/headers';
import { API_URL, ApiError } from './api';

export async function serverApi<T>(path: string): Promise<T> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${encodeURIComponent(value)}`)
    .join('; ');

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      cache: 'no-store',
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
    });
  } catch (error) {
    throw new ApiError(
      0,
      'The store service is temporarily unavailable. Please try again in a moment.',
      { cause: error },
    );
  }

  const data = (await response.json().catch(() => ({}))) as { message?: string | string[] } & T;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      Array.isArray(data.message) ? data.message.join(', ') : (data.message ?? 'Request failed'),
    );
  }
  return data;
}
