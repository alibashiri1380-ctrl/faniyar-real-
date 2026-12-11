import { NextRequest } from 'next/server';
import { currentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { done, error } from '@/lib/http';

export async function POST(req: NextRequest) {
  const u = await currentUser();
  if (!u || u.role !== 'TECHNICIAN' || !u.technician || u.technician.status !== 'APPROVED') return error('حساب متخصص تأییدشده لازم است.', 403);
  const techId = u.technician.id;

  const f = await req.formData();
  const orderId = String(f.get('orderId') || '');
  const rawAmount = String(f.get('amountToman') || '').trim();
  const note = String(f.get('note') || '').slice(0, 1000);
  if (!/^\d{1,12}$/.test(rawAmount) || BigInt(rawAmount) <= 0n) return error('مبلغ پیشنهاد معتبر نیست.');
  const amount = BigInt(rawAmount);

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      status: { in: ['OPEN', 'QUOTING'] },
      service: { technicians: { some: { technicianId: techId } } },
      city: { areas: { some: { technicianId: techId } } },
    },
  });
  if (!order) return error('این سفارش برای شما قابل ارائه نیست.', 404);

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.$transaction([
    prisma.offer.upsert({
      where: { orderId_technicianId: { orderId, technicianId: techId } },
      create: { orderId, technicianId: techId, amountToman: amount, note, expiresAt },
      update: { amountToman: amount, note, expiresAt },
    }),
    prisma.order.update({ where: { id: orderId }, data: { status: 'QUOTING' } }),
  ]);
  return done(req, '/technician');
}
