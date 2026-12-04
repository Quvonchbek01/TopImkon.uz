# Launch checklist (MVP)

> Har bir bandni **o'zingiz** tekshirib, `[x]` qiling. Bitta ham `[ ]` qolsa —
> saytni ommaga e'lon qilmang. (PROJECT_SPEC.md §16 va STAGE_PROMPTS.md "MVP launch
> gate".) Oxirgi tekshiruv: **2026-12-04**.

## 1. Texnik tayyorlik

| # | Band | Holat | Tekshirish |
|---|---|---|---|
| 1.1 | `npm run check` o'tadi (typecheck, lint, i18n, testlar, Prettier) | ✅ 253 test | terminal |
| 1.2 | `npm run build` muvaffaqiyatli | ✅ | terminal |
| 1.3 | Playwright e2e (2 MVP oqimi) yashil | ✅ 4/4 | `npm run test:e2e` |
| 1.4 | RLS har bir jadvalda yoqilgan va testlar o'tadi | ✅ `rls-coverage.test.ts` | `npm test` |
| 1.5 | `sitemap.xml` va `robots.txt` ochiladi | ✅ lokalda | brauzer |
| 1.6 | Security header'lar (CSP, HSTS, X-Frame-Options) | ✅ | `curl -I https://topimkon.uz/uz` |
| 1.7 | `/api/health` → `{"status":"ok","db":"ok"}` | ✅ lokalda | brauzer/uptime |
| 1.8 | Lighthouse: SEO ≥ 95, a11y ≥ 95, best practices ≥ 95 | ✅ 100 / 100 / 100 | Lighthouse |
| 1.9 | Lighthouse mobile performance ≥ 90 | ⛔ 84 / 71 / 72 (DEFERRED 2.1) | Lighthouse |
| 1.10 | `npm run i18n:check` (3 til, 740 kalit) | ✅ | terminal |
| 1.11 | Yangi imlo tekshiruvi (`o‘`, `g‘`, `sh`, `ch` yo'q) | ✅ | `npm run i18n:check` |
| 1.12 | `/dev/design` faqat staff uchun | ✅ | guest sifatida ochib ko'rish |

## 2. Deploy (docs/DEPLOY.md bo'yicha)

| # | Band | Holat | Tekshirish |
|---|---|---|---|
| 2.1 | Supabase production loyihasi + 0013 migratsiya | ✅ `grqowerwtulrsgyrvpxa` | `supabase migration list --remote` |
| 2.2 | `pg_cron` arxivlash vazifasi qo'shilgan | ✅ `archive-expired-daily` | Supabase cron jadvali |
| 2.3 | Birinchi admin `admin_roles` da | ✅ | `/uz/admin` ochiladi |
| 2.4 | Netlify'da sayt ishlaydi | ✅ `topimkon.netlify.app` | `/api/health` → `db: ok` |
| 2.5 | Domen + SSL (Cloudflare, Full strict) | ⛔ | `https://topimkon.uz` |
| 2.6 | Env o'zgaruvchilar Netlify'da (5 ta) | ✅ | deploy log'ida xato yo'q |
| 2.7 | Brevo SMTP: tasdiqlash xati keladi | ⛔ | parolni tiklash |
| 2.8 | Google bilan kirish ishlaydi | ⛔ | bir marta sinab ko'rish |
| 2.9 | Sentry xatoni ushlaydi (ixtiyoriy) | ⛔ | ataylab xato chaqirish |
| 2.10 | UptimeRobot `/api/health` ni kuzatadi | ⛔ | monitor "Up" |

## 3. Kontent (launch gate)

| # | Band | Holat | Tekshirish |
|---|---|---|---|
| 3.1 | **150** ta e'lon qilingan **real** e'lon | 25 / 150 ⛔ | Admin → E'lonlar |
| 3.2 | 14 turdan kamida **10** tasi | 10 / 14 ✅ | admin filtr |
| 3.3 | **70%** e'lon oxirgi 30 kunda tekshirilgan | 100% (25/25) ✅ | dashboard "Qayta tekshirish" |
| 3.4 | Har bir e'lonning rasmiy `source_url` va `application_url` si bor | ✅ 25/25 | `content/real/batch-01-sources.json` |
| 3.5 | Demo ma'lumot o'chirilgan (`scripts/delete-demo-data.sql`) | ✅ 2026-12-04 | `select count(*) ... where is_demo` = 0 |
| 3.6 | O'z so'zlarimiz bilan yozilgan tavsif (ko'chirilmagan) | ✅ | qo'lda ko'rik |

## 4. Huquqiy va aloqa

| # | Band | Holat |
|---|---|---|
| 4.1 | Maxfiylik siyosati va foydalanish shartlari haqiqiy matn bilan | ⛔ (hozir placeholder) |
| 4.2 | Aloqa sahifasida ishlaydigan email/Telegram | ⛔ |
| 4.3 | Telegram kanali uchun 3–5 tayyor post | ⛔ (`/admin/telegram`) |
| 4.4 | Google Search Console'ga sitemap yuborilgan | ⛔ |
| 4.5 | Zaxira: oylik `pg_dump` bajarilgan (docs/BACKUPS.md) | ⛔ |

## 5. E'lon qilingandan keyingi birinchi hafta

| # | Band | Holat |
|---|---|---|
| 5.1 | Har kuni `/admin`: yangi shikoyat va takliflar | ⛔ |
| 5.2 | Haftada 2 marta: yangi e'lonlar + yaqinlashayotganlarni qayta tekshirish | ⛔ |
| 5.3 | Sentry'da yangi xatolar yo'qligi | ⛔ |
| 5.4 | Netlify kredit sarfi 300 dan oshmagan | ⛔ |
| 5.5 | Supabase baza hajmi 400 MB dan past | ⛔ |
