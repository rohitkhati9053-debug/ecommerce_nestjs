import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value;
  let payload: { role?: string; exp?: number } | null = null;
  if (token) {
    try {
      const encodedPayload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const paddedPayload = encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, '=');
      payload = JSON.parse(atob(paddedPayload)) as { role?: string; exp?: number };
    } catch {
      payload = null;
    }
  }
  const expired = payload?.exp ? payload.exp * 1000 <= Date.now() : true;
  if (!token || !payload || expired) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set(
      'reason',
      request.nextUrl.pathname.startsWith('/checkout') ? 'checkout-required' : 'login-required',
    );
    loginUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (payload.role !== 'admin') return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.next();
}
export const config = {
  matcher: [
    '/wishlist/:path*',
    '/checkout/:path*',
    '/orders/:path*',
    '/account/:path*',
    '/admin/:path*',
  ],
};
