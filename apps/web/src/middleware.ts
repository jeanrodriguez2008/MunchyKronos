import { NextRequest, NextResponse } from 'next/server';
import { API_URL } from '@/lib/env';
import { COOKIE_ACCESS, COOKIE_REFRESH, ACCESS_TOKEN_MAX_AGE, REFRESH_TOKEN_MAX_AGE } from '@/lib/cookies';
import { isJwtExpired } from '@/lib/jwt';

const PROTECTED_PREFIXES = ['/dashboard', '/compensatory', '/absences', '/admin'];

async function refreshTokens(request: NextRequest): Promise<NextResponse | null> {
  const refresh = request.cookies.get(COOKIE_REFRESH)?.value;
  if (!refresh) return null;

  try {
    const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { accessToken: string; refreshToken: string };
    const response = NextResponse.next();
    response.cookies.set(COOKIE_ACCESS, data.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ACCESS_TOKEN_MAX_AGE,
    });
    response.cookies.set(COOKIE_REFRESH, data.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_TOKEN_MAX_AGE,
    });
    return response;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const access = request.cookies.get(COOKIE_ACCESS)?.value;

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  if (!isProtected) {
    if (pathname === '/login' && access && !isJwtExpired(access)) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  if (access && !isJwtExpired(access)) {
    return NextResponse.next();
  }

  const refreshed = await refreshTokens(request);
  if (refreshed) return refreshed;

  const loginUrl = new URL('/login', request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/dashboard/:path*', '/compensatory/:path*', '/absences/:path*', '/admin/:path*', '/login'],
};
