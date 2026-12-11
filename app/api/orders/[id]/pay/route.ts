import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { currentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { error } from '@/lib/http';
import { startPayment } from '@/lib/payment';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u || u.role !== 'CUSTOMER') return error('دسترسی غیرمجاز', 403);
  const { id } = await params;
  const order = await prisma.order.findFirst({ where: { id, customerId: u.id, status: 'AWAITING_PAYMENT' } });
  if (!order || !order.finalPriceToman || order.finalPriceToman <= 0n) return error('این سفارش قابل پرداخت نیست.', 400);

  try {
    const p = await startPayment({ amountToman: order.finalPriceToman, orderNumber: order.orderNumber, phone: u.phone });
    await prisma.payment.create({
      data: { orderId: order.id, amountToman: order.finalPriceToman, gateway: p.gateway, authority: p.authority, idempotencyKey: randomUUID() },
    });
    const wantsJson = req.headers.get('authorization') || req.headers.get('accept')?.includes('application/json');
    return wantsJson ? NextResponse.json({ ok: true, paymentUrl: p.url }) : NextResponse.redirect(p.url, 303);
  } catch (e) {
    return error(e instanceof Error ? e.message : 'خطا در شروع پرداخت', 502);
  }
}
