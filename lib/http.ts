import { NextResponse } from 'next/server';

export const error = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** کلاینت API (اپ موبایل با Bearer یا درخواست با Accept: JSON) پاسخ JSON می‌گیرد؛ فرم‌های وب به صفحه برمی‌گردند. */
export function done(req: Request, path: string, data: Record<string, unknown> = {}, status = 200) {
  const wantsJson = req.headers.get('authorization') || req.headers.get('accept')?.includes('application/json');
  if (wantsJson) return NextResponse.json({ ok: true, ...data }, { status });
  return NextResponse.redirect(new URL(path, req.url), 303);
}
