import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value;
  if (!token)
    return NextResponse.redirect(
      new URL(`/login?next=${encodeURIComponent(request.nextUrl.pathname)}`, request.url),
    );
  if (request.nextUrl.pathname.startsWith('/admin')) {
    try {
      const payload = JSON.parse(
        atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
      ) as { role?: string };
      if (payload.role !== 'admin') return NextResponse.redirect(new URL('/', request.url));
    } catch {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }
  return NextResponse.next();
}
export const config = {
  matcher: ['/cart/:path*', '/checkout/:path*', '/orders/:path*', '/account/:path*', '/admin/:path*'],
};
