import { cookies } from 'next/headers';
import { API_URL } from './env';
import { COOKIE_ACCESS } from './cookies';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Cliente HTTP server-side tipado hacia el backend NestJS.
 * Inyecta el access token desde la cookie httpOnly (sin exponerlo al cliente).
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_ACCESS)?.value;

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new ApiError(res.status, body || res.statusText);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

/**
 * Extrae un mensaje legible a partir de un error de la API.
 */
export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    try {
      const parsed = JSON.parse(error.message) as { message?: string | string[] };
      const msg = parsed?.message;
      if (typeof msg === 'string' && msg) return msg;
      if (Array.isArray(msg) && typeof msg[0] === 'string') return msg[0];
    } catch {
      // no es JSON; usar el cuerpo tal cual
    }
    return error.message || 'Error del servidor.';
  }
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado.';
}
