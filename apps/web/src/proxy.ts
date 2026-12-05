import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { COOKIES_KEYS } from '@robin/constants';
import * as jose from 'jose';
import { applyAuthCookiesToResponse } from '@/features/auth/cookies';

const AUTH_ROUTES = ['/login', '/register'];
const PROTECTED_ROUTES = ['/organizations', '/dashboard'];

function matchesRoute(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

function getApiUrl(path: string) {
  const apiUrl = process.env.API_URL;
  return apiUrl ? `${apiUrl.replace(/\/+$/, '')}${path}` : undefined;
}

async function isAccessTokenValid(accessToken: string): Promise<boolean> {
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  if (accessSecret) {
    try {
      const secret = new TextEncoder().encode(accessSecret);
      await jose.jwtVerify(accessToken, secret);
      return true;
    } catch {
      // The API can still validate tokens if its secret is not configured here.
    }
  }

  const meUrl = getApiUrl('/auth/me');
  if (!meUrl) return false;

  const response = await fetch(meUrl, {
    headers: { Cookie: `${COOKIES_KEYS.ACCESS_TOKEN}=${accessToken}` },
    cache: 'no-store',
  });
  if (response.status === 401) return false;
  if (!response.ok) {
    throw new Error(`Access-token validation failed with status ${response.status}`);
  }
  return response.ok;
}

async function refreshSession(
  refreshToken: string,
  response: NextResponse,
): Promise<boolean> {
  const refreshUrl = getApiUrl('/auth/refresh');
  if (!refreshUrl) return false;

  const refreshRes = await fetch(refreshUrl, {
    method: 'POST',
    headers: { Cookie: `${COOKIES_KEYS.REFRESH_TOKEN}=${refreshToken}` },
    cache: 'no-store',
  });

  if (refreshRes.status === 401) return false;
  if (!refreshRes.ok) {
    throw new Error(`Session refresh failed with status ${refreshRes.status}`);
  }

  applyAuthCookiesToResponse(response, refreshRes.headers.getSetCookie());
  return true;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get(COOKIES_KEYS.ACCESS_TOKEN)?.value;
  const refreshToken = request.cookies.get(COOKIES_KEYS.REFRESH_TOKEN)?.value;

  const isAuthRoute = AUTH_ROUTES.some((route) =>
    matchesRoute(pathname, route),
  );
  const isProtected = PROTECTED_ROUTES.some((route) =>
    matchesRoute(pathname, route),
  );

  const isValid = accessToken && (isAuthRoute || isProtected)
    ? await isAccessTokenValid(accessToken)
    : false;

  if (isAuthRoute && isValid) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  if (isAuthRoute && refreshToken) {
    const response = NextResponse.redirect(new URL('/dashboard', request.url));
    if (await refreshSession(refreshToken, response)) {
      return response;
    }
  }
  if (isProtected && !isValid) {
    if (refreshToken) {
      const response = NextResponse.next();
      if (await refreshSession(refreshToken, response)) {
        return response;
      }
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
