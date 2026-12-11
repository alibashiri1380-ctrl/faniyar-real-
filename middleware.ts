import { NextRequest, NextResponse } from 'next/server';
export function middleware(req: NextRequest) {
  const origin = req.headers.get('origin') || '';
  const allowed = (process.env.APP_CORS_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
  const headers = new Headers();
  if (allowed.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') return new NextResponse(null, { status: 204, headers });
  const response = NextResponse.next();
  headers.forEach((v,k)=>response.headers.set(k,v));
  return response;
}
export const config = { matcher: '/api/:path*' };
