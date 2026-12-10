'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { API_URL } from '@/lib/env';
import {
  ACCESS_TOKEN_MAX_AGE,
  COOKIE_ACCESS,
  COOKIE_REFRESH,
  REFRESH_TOKEN_MAX_AGE,
} from '@/lib/cookies';
import { loginSchema } from '../_schemas/login';

export interface LoginState {
  error?: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; role: string };
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Correo o contraseña inválidos.' };
  }

  const { email, password } = parsed.data;

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    });
  } catch {
    return { error: 'No se pudo conectar con el servidor. Intenta de nuevo.' };
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
    const raw = body?.message;
    const message = Array.isArray(raw) ? raw[0] : raw;
    return { error: message ?? 'Credenciales inválidas.' };
  }

  const data = (await res.json()) as LoginResponse;
  const store = await cookies();

  store.set(COOKIE_ACCESS, data.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  store.set(COOKIE_REFRESH, data.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });

  redirect('/dashboard');
}
