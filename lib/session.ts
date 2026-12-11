import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { prisma } from './prisma';
import type { Role } from '@prisma/client';

function loadSecret() {
  const s = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === 'production' && (!s || s.length < 32 || s.startsWith('replace-with'))) {
    throw new Error('SESSION_SECRET باید در محیط production یک مقدار تصادفی حداقل ۳۲ کاراکتری باشد.');
  }
  return new TextEncoder().encode(s || 'dev-only-change-this-secret-32-chars');
}
const secret = loadSecret();

export async function createSession(user: { id: string; role: Role }) {
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);
  (await cookies()).set('faniyar_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

export async function currentUser() {
  const h = await headers();
  const bearer = h.get('authorization')?.replace(/^Bearer\s+/i, '');
  const token = bearer || (await cookies()).get('faniyar_session')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub) return null;
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { technician: true } });
    return user && user.isActive ? user : null; // کاربر غیرفعال نباید وارد شود
  } catch {
    return null;
  }
}

export async function requireRole(roles: Role[]) {
  const user = await currentUser();
  if (!user || !roles.includes(user.role)) return null;
  return user;
}
