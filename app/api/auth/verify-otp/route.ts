import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/session';
import { normalizePhone } from '@/lib/phone';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const phone = normalizePhone(body?.phone);
    const code = typeof body?.code === 'string' ? body.code.replace(/\s/g, '') : '';
    if (!phone || !/^\d{6}$/.test(code)) return NextResponse.json({ error: 'اطلاعات ناقص یا نامعتبر است.' }, { status: 400 });

    const otp = await prisma.otpCode.findFirst({ where: { phone, consumedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' } });
    const bad = NextResponse.json({ error: 'کد نادرست یا منقضی است.' }, { status: 400 });
    if (!otp || otp.attempts >= 5) return bad;

    const given = Buffer.from(createHash('sha256').update(code).digest('hex'));
    const stored = Buffer.from(otp.codeHash);
    if (given.length !== stored.length || !timingSafeEqual(given, stored)) {
      await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      return bad;
    }
    await prisma.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });

    const adminPhone = normalizePhone(process.env.INITIAL_ADMIN_PHONE || '');
    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone, role: adminPhone && phone === adminPhone ? 'ADMIN' : 'CUSTOMER' },
    });
    if (!user.isActive) return NextResponse.json({ error: 'این حساب غیرفعال شده است.' }, { status: 403 });

    const token = await createSession(user);
    return NextResponse.json({ ok: true, role: user.role, token, userId: user.id });
  } catch {
    return NextResponse.json({ error: 'خطای سرور' }, { status: 500 });
  }
}
