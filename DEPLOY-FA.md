# راه‌اندازی روی سرور

## پیش‌نیاز
- یک سرور لینوکس با Docker و Docker Compose (برای درگاه‌ها/پیامک ایرانی، معمولاً سرور داخل ایران مناسب‌تر است)
- یک دامنه که A-record آن به IP سرور اشاره کند
- حساب پیامکی (کاوه‌نگار: یک قالب `verify/lookup` با یک توکن بسازید و نام آن را در `SMS_TEMPLATE` بگذارید)
- مرچنت‌کد زرین‌پال (یا هر درگاه مجاز؛ کد `lib/payment.ts` را مطابق آن تطبیق دهید)

## مراحل
1. پوشه پروژه را روی سرور کپی کنید و `.env.production.example` را به `.env` کپی و پر کنید.
2. (توصیه‌شده) روی لپ‌تاپ یک بار `npx prisma migrate dev --name init` بزنید و پوشه `prisma/migrations` را همراه پروژه بفرستید. بدون آن، از `db push` استفاده می‌شود.
3. اجرا:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   docker compose -f docker-compose.prod.yml exec app npm run db:seed
   ```
4. `https://دامنه-شما` را باز کنید؛ Caddy گواهی HTTPS را خودکار می‌گیرد. با شماره `INITIAL_ADMIN_PHONE` وارد شوید تا مدیر شوید.
5. در `apps/mobile/app.json` و `apps/mobile/.env` مقدار آدرس API را آدرس دامنه بگذارید، سپس طبق `BUILD-APK-FA.md` APK بسازید.

## پشتیبان‌گیری
```bash
docker compose -f docker-compose.prod.yml exec db pg_dump -U faniyar faniyar > backup-$(date +%F).sql
```
این دستور را با cron روزانه اجرا کنید و فایل را بیرون از سرور نگه دارید.

## هنوز پیش از دریافت پول واقعی لازم است
- مشاور حقوقی/مالی: قرارداد متخصصان، مدل تسویه و مجوز دریافت وجه
- دفترکل مالی، تسویه با متخصص، بازپرداخت، مدیریت اختلاف (در کد وجود ندارد)
- آپلود امن مدارک، چت و اعلان، تست‌های خودکار
