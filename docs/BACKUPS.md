# Zaxira nusxalar (backups)

Supabase **bepul** tarifida avtomatik zaxira yo'q. Shuning uchun:

## 1. Oylik qo'lda eksport (majburiy, 10 daqiqa)

Har oyning 1-kunida:

1. Supabase → **Database → Backups** → **Download** (agar mavjud bo'lsa), yoki
2. Terminalda to'liq dump:

```powershell
$env:PGPASSWORD = '<database paroli>'
pg_dump "postgresql://postgres:<parol>@db.<project-ref>.supabase.co:5432/postgres" `
  --no-owner --no-privileges --clean --if-exists `
  -f "backups/topimkon-$(Get-Date -Format yyyy-MM-dd).sql"
```

3. Faylni **Google Drive** yoki tashqi diskka ko'chiring (git'ga qo'ymang!).
4. `PROGRESS.md` dagi "Backups" bo'limiga sanani yozing.

> `backups/` papkasi `.gitignore` da — baza dump'i hech qachon repoga tushmasin.

## 2. Ixtiyoriy: haftalik GitHub Action

`.github/workflows/backup.yml` tayyor, lekin **o'chirilgan** (faqat qo'lda yoki
secret qo'yilgandan keyin ishlaydi).

Yoqish uchun:

1. GitHub → **Settings → Secrets and variables → Actions → New repository secret**
2. Nomi: `SUPABASE_DB_URL`
3. Qiymat: `postgresql://postgres:<parol>@db.<project-ref>.supabase.co:5432/postgres`
4. Keyin workflow'ni **Actions → Database backup → Run workflow** bilan qo'lda sinang.

Natija: har hafta dushanba 03:00 UTC da dump olinadi va **7 kun** artifact sifatida
saqlanadi (GitHub bepul limitida). Uzoq muddatli saqlash uchun faylni yuklab oling.

## 3. Tiklash (restore)

```powershell
psql "postgresql://postgres:<parol>@db.<project-ref>.supabase.co:5432/postgres" `
  -f "backups/topimkon-2026-12-01.sql"
```

Tiklashdan oldin **yangi** Supabase loyihasida sinab ko'ring; production bazaga
to'g'ridan-to'g'ri tiklamang.

## 4. Nima zaxiralanadi

| Narsa | Zaxirada bormi |
|---|---|
| E'lonlar, tarjimalar, tashkilotlar | ha (dump) |
| Foydalanuvchi profillari, saqlanganlar, shikoyatlar | ha (dump) |
| Login foydalanuvchilari (`auth.users`) | ha, lekin parollar hash ko'rinishida |
| Storage fayllari | MVP'da yo'q (logo URL tashqi) |
| `.env.local` | **yo'q** — parol menejerida saqlang |
