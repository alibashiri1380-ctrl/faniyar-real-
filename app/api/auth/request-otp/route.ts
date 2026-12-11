import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHash, randomInt } from 'crypto';
import { normalizePhone } from '@/lib/phone';
import { sendOtpSms } from '@/lib/sms';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const phone = normalizePhone(body?.phone);
    if (!phone) return NextResponse.json({ error: 'شماره موبایل معتبر نیست.' }, { status: 400 });

    const recent = await prisma.otpCode.count({ where: { phone, createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) } } });
    if (recent >= 4) return NextResponse.json({ error: 'تعداد درخواست زیاد است؛ کمی بعد تلاش کنید.' }, { status: 429 });

    const code = String(randomInt(100000, 1000000));
    const otp = await prisma.otpCode.create({ data: { phone, codeHash: createHash('sha256').update(code).digest('hex'), expiresAt: new Date(Date.now() + 5 * 60 * 1000) } });
    try {
      await sendOtpSms(phone, code);
    } catch (e) {
      await prisma.otpCode.delete({ where: { id: otp.id } }).catch(() => {});
      console.error('[OTP] SMS failed:', e instanceof Error ? e.message : e);
      return NextResponse.json({ error: 'ارسال پیامک ممکن نشد؛ کمی بعد دوباره تلاش کنید.' }, { status: 503 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'خطای سرور' }, { status: 500 });
  }
}
