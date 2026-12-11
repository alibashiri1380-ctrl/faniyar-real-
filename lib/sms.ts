/** ارسال کد ورود. پشتیبانی: console (فقط توسعه) و kavenegar (قالب verify/lookup). */
export async function sendOtpSms(phoneE164: string, code: string): Promise<void> {
  const provider = process.env.SMS_PROVIDER || 'console';
  const isProd = process.env.NODE_ENV === 'production';

  if (provider === 'console') {
    if (isProd) throw new Error('SMS_PROVIDER=console در production مجاز نیست.');
    console.info(`[FANIYAR DEV OTP] ${phoneE164}: ${code}`);
    return;
  }

  if (provider === 'kavenegar') {
    const key = process.env.SMS_API_KEY;
    const template = process.env.SMS_TEMPLATE;
    if (!key || !template) throw new Error('SMS_API_KEY و SMS_TEMPLATE برای کاوه‌نگار لازم است.');
    const receptor = phoneE164.startsWith('+98') ? '0' + phoneE164.slice(3) : phoneE164;
    const url = `https://api.kavenegar.com/v1/${encodeURIComponent(key)}/verify/lookup.json`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ receptor, token: code, template }),
      signal: AbortSignal.timeout(10_000),
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok || data?.return?.status !== 200) throw new Error(`ارسال پیامک ناموفق بود (${data?.return?.status ?? res.status}).`);
    return;
  }

  throw new Error(`SMS_PROVIDER «${provider}» پشتیبانی نمی‌شود.`);
}
