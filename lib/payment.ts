/** درگاه پرداخت: zarinpal (واقعی) یا mock (فقط توسعه). مبلغ‌ها به تومان‌اند. */
const ZP = 'https://payment.zarinpal.com/pg/v4/payment';

export const gatewayName = () => process.env.PAYMENT_GATEWAY || 'mock';
export const baseUrl = () => (process.env.APP_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

export async function startPayment(opts: { amountToman: bigint; orderNumber: number; phone: string }) {
  const gateway = gatewayName();
  if (gateway === 'mock') {
    if (process.env.NODE_ENV === 'production') throw new Error('درگاه mock در production مجاز نیست.');
    const authority = 'MOCK' + Date.now() + Math.random().toString(36).slice(2, 8);
    return { gateway, authority, url: `${baseUrl()}/api/payments/callback?Authority=${authority}&Status=OK` };
  }
  if (gateway !== 'zarinpal') throw new Error('PAYMENT_GATEWAY نامعتبر است.');
  const merchant_id = process.env.ZARINPAL_MERCHANT_ID;
  if (!merchant_id) throw new Error('ZARINPAL_MERCHANT_ID تنظیم نشده است.');
  const res = await fetch(`${ZP}/request.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      merchant_id,
      amount: Number(opts.amountToman),
      currency: 'IRT',
      callback_url: `${baseUrl()}/api/payments/callback`,
      description: `سفارش فنیار شماره ${opts.orderNumber}`,
      metadata: { mobile: opts.phone.startsWith('+98') ? '0' + opts.phone.slice(3) : opts.phone },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const data: any = await res.json().catch(() => ({}));
  const authority = data?.data?.authority;
  if (!res.ok || data?.data?.code !== 100 || !authority) throw new Error('ایجاد تراکنش در درگاه ناموفق بود.');
  return { gateway, authority: String(authority), url: `https://payment.zarinpal.com/pg/StartPay/${authority}` };
}

/** تأیید سمت سرور؛ true فقط وقتی درگاه پرداخت را تأیید کرده باشد. */
export async function verifyPayment(gateway: string, authority: string, amountToman: bigint) {
  if (gateway === 'mock') return process.env.NODE_ENV !== 'production' ? { ok: true, ref: 'MOCK-REF' } : { ok: false, ref: null };
  const merchant_id = process.env.ZARINPAL_MERCHANT_ID;
  if (gateway !== 'zarinpal' || !merchant_id) return { ok: false, ref: null };
  const res = await fetch(`${ZP}/verify.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ merchant_id, amount: Number(amountToman), authority }),
    signal: AbortSignal.timeout(15_000),
  });
  const data: any = await res.json().catch(() => ({}));
  const code = data?.data?.code; // 100 موفق، 101 قبلاً تأیید شده
  return { ok: code === 100 || code === 101, ref: data?.data?.ref_id ? String(data.data.ref_id) : null };
}
