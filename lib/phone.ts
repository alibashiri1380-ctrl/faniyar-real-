const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';

/** تبدیل شماره موبایل به قالب E.164 (مثلاً 0912... → +98912...). اگر نامعتبر بود null برمی‌گرداند. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let d = raw
    .replace(/[\s\-()]/g, '')
    .replace(/[۰-۹]/g, (c) => String(FA.indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String(AR.indexOf(c)));
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (/^09\d{9}$/.test(d)) d = '+98' + d.slice(1);
  else if (/^9\d{9}$/.test(d)) d = '+98' + d;
  else if (/^989\d{9}$/.test(d)) d = '+' + d;
  return /^\+[1-9]\d{9,14}$/.test(d) ? d : null;
}
