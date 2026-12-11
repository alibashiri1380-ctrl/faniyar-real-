#!/bin/sh
set -e
if [ -d prisma/migrations ]; then
  npx prisma migrate deploy
else
  echo "WARNING: پوشه prisma/migrations وجود ندارد؛ از db push استفاده می‌شود. پیش از انتشار جدی migration بسازید."
  npx prisma db push --skip-generate
fi
exec npx next start -p 3000
