import { NextRequest } from 'next/server';
import { currentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { done, error } from '@/lib/http';

export async function POST(req: NextRequest) {
  const u = await currentUser();
  if (!u) return error('ورود لازم است.', 401);
  if (u.role === 'ADMIN') return error('حساب مدیر نمی‌تواند پروفایل متخصص بسازد.', 403);

  const f = await req.formData();
  const fullName = String(f.get('fullName') || '').trim();
  const specialtySummary = String(f.get('specialtySummary') || '').trim();
  const experienceYears = Number(f.get('experienceYears') || 0);
  const serviceIds = [...new Set(f.getAll('serviceIds').map(String))];
  const cityIds = [...new Set(f.getAll('cityIds').map(String))];

  if (!fullName || !specialtySummary || !Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 60)
    return error('اطلاعات پروفایل معتبر نیست.');
  if (!serviceIds.length || !cityIds.length) return error('حداقل یک خدمت و یک شهر انتخاب کنید.');

  const [services, cities] = await Promise.all([
    prisma.service.findMany({ where: { id: { in: serviceIds }, isActive: true }, select: { id: true } }),
    prisma.city.findMany({ where: { id: { in: cityIds }, isActive: true }, select: { id: true } }),
  ]);
  if (services.length !== serviceIds.length || cities.length !== cityIds.length) return error('خدمت یا شهر انتخاب‌شده معتبر نیست.');

  await prisma.$transaction(async (tx) => {
    const tech = await tx.technicianProfile.upsert({
      where: { userId: u.id },
      create: { userId: u.id, specialtySummary, experienceYears },
      // ویرایش پروفایل، حساب را دوباره به صف بررسی مدیر می‌فرستد
      update: { specialtySummary, experienceYears, status: 'PENDING', rejectionReason: null },
    });
    await tx.user.update({ where: { id: u.id }, data: { fullName, role: 'TECHNICIAN' } });
    await tx.technicianService.deleteMany({ where: { technicianId: tech.id } });
    await tx.technicianService.createMany({ data: serviceIds.map((serviceId) => ({ technicianId: tech.id, serviceId })) });
    await tx.serviceArea.deleteMany({ where: { technicianId: tech.id } });
    await tx.serviceArea.createMany({ data: cityIds.map((cityId) => ({ technicianId: tech.id, cityId })) });
  });
  return done(req, '/technician');
}
