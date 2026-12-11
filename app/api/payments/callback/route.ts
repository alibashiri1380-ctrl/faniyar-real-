import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPayment } from '@/lib/payment';

const back = (req: NextRequest, status: string) => NextResponse.redirect(new URL(`/customer?payment=${status}`, req.url), 303);

// بازگشت از درگاه. اعتبار پرداخت فقط با تأیید سمت سرور تعیین می‌شود، نه با پارامترهای URL.
export async function GET(req: NextRequest) {
  const authority = req.nextUrl.searchParams.get('Authority') || '';
  const status = req.nextUrl.searchParams.get('Status') || '';
  if (!authority) return back(req, 'invalid');

  const payment = await prisma.payment.findUnique({ where: { authority } });
  if (!payment) return back(req, 'invalid');
  if (payment.status === 'SUCCEEDED') return back(req, 'ok'); // تکراری؛ idempotent

  if (status !== 'OK') {
    await prisma.payment.updateMany({ where: { id: payment.id, status: 'INITIATED' }, data: { status: 'FAILED' } });
    return back(req, 'failed');
  }

  const v = await verifyPayment(payment.gateway, authority, payment.amountToman);
  if (!v.ok) {
    await prisma.payment.updateMany({ where: { id: payment.id, status: 'INITIATED' }, data: { status: 'FAILED' } });
    return back(req, 'failed');
  }

  await prisma.$transaction(async (tx) => {
    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, status: 'INITIATED' },
      data: { status: 'SUCCEEDED', referenceId: v.ref, verifiedAt: new Date() },
    });
    if (claimed.count === 0) return; // درخواست هم‌زمان دیگری پردازش کرد
    await tx.order.updateMany({
      where: { id: payment.orderId, status: 'AWAITING_PAYMENT' },
      data: { status: 'PAID' },
    });
    await tx.orderEvent.create({
      data: { orderId: payment.orderId, fromStatus: 'AWAITING_PAYMENT', toStatus: 'PAID', note: `پرداخت تأیید شد (${payment.gateway})` },
    });
  });
  return back(req, 'ok');
}
