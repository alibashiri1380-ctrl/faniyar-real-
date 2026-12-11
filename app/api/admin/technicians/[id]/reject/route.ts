import { NextRequest } from 'next/server';
import { currentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { done, error } from '@/lib/http';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u || u.role !== 'ADMIN') return error('دسترسی غیرمجاز', 403);
  const { id } = await params;
  const f = await req.formData();
  const reason = String(f.get('reason') || 'مدارک یا اطلاعات تأیید نشد.').slice(0, 500);
  const exists = await prisma.technicianProfile.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return error('متخصص پیدا نشد.', 404);
  await prisma.technicianProfile.update({ where: { id }, data: { status: 'REJECTED', reviewedById: u.id, reviewedAt: new Date(), rejectionReason: reason } });
  return done(req, '/admin');
}
