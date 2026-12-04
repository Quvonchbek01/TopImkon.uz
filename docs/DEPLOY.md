# TopImkon.uz — saytni internetga chiqarish (bosqichma-bosqich)

> Bu qo'llanma **hech qachon deploy qilmagan odam** uchun yozilgan. Har qadamda
> nima bosilishi va terminalga nima yozilishi aniq ko'rsatilgan. Hammasi **bepul**
> tariflarda bajariladi. Vaqt: birinchi marta taxminan **2 soat**.

Nima ishlatamiz:

| Xizmat | Nima uchun | Bepul tarif |
|---|---|---|
| **Supabase** | baza, login, fayllar | 500 MB baza, 50 000 foydalanuvchi, 1 hafta ishlatilmasa to'xtaydi |
| **Netlify** | saytni hosting qilish | 300 kredit/oy (2026-12-04 holatiga) |
| **Brevo** | tasdiqlash va parol tiklash xatlari | kuniga 300 xat |
| **Cloudflare** | domen (DNS) va himoya | bepul |
| **UptimeRobot** | sayt ishlayaptimi — tekshirib turadi | 50 monitor, 5 daqiqada bir |

> ⚠️ Har birining bepul tarifi vaqt o'tishi bilan o'zgaradi. Har 3 oyda bir marta
> narx sahifalarini tekshirib, `DEFERRED.md` va `PROJECT_SPEC.md` §18 ni yangilang.

---

## 0. Oldindan tayyorlab qo'yish (5 daqiqa)

1. **GitHub** akkaunti bor bo'lsin (loyiha shu yerda: `Quvonchbek01/TopImkon.uz`).
2. **Node.js 22** o'rnatilgan bo'lsin (terminalda `node -v` → `v22...`).
3. Kompyuterda loyiha papkasida turing:

```powershell
cd C:\Users\Lenovo\Projects\TopImkon.uz
npm install
```

4. Hisoblar oching (bepul, karta so'ralmaydi): [supabase.com](https://supabase.com), [netlify.com](https://netlify.com), [brevo.com](https://brevo.com), [cloudflare.com](https://cloudflare.com), [uptimerobot.com](https://uptimerobot.com).

---

## 1. Supabase: yangi loyiha (10 daqiqa)

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. To'ldiring:
   - **Name:** `topimkon`
   - **Database Password:** kuchli parol yozing va **saqlab qo'ying** (keyin kerak bo'ladi).
   - **Region:** `Frankfurt (eu-central-1)` yoki O'zbekistonga eng yaqin.
3. **Create new project** → 2–3 daqiqa kuting.

### 1.1 Kalitlarni olish

**Project Settings → API** bo'limida:

- **Project URL** → `https://xxxxx.supabase.co`
- **anon public** kalit
- **service_role** kalit (⚠️ hech kimga bermang, brauzerga chiqmaydi)

### 1.2 Migratsiyalarni yuborish (bazani yaratish)

Terminalda, loyiha papkasida:

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote --yes
npx supabase db push --remote --yes --include-seed   # 40 ta demo e'lon (ixtiyoriy)
```

`<project-ref>` — loyiha manzilidagi `xxxxx` qismi (`https://xxxxx.supabase.co`).

> ⚠️ **CLI 3.3.0:** `db push` sukut bo'yicha **lokal** bazaga yozadi va
> `Target: local stack (127.0.0.1:54322)` deb chiqaradi. Har doim **`--remote`** qo'shing.
>
> Migratsiyalar demo ma'lumotni yuklamaydi — demo e'lonlar `supabase/seed.sql` da,
> ular faqat `--include-seed` bilan yuboriladi.

Tekshirish:

```powershell
npx supabase migration list --remote
```

Har bir qatorda `remote` ustunida raqam bo'lishi kerak (0001–0013).

**Tekshirish:** Supabase → **Table Editor** → `opportunities` jadvalida 40 qator bo'lishi kerak.

### 1.3 Taqvim vazifasi (pg_cron)

Muddati o'tgan e'lonlarni arxivlash uchun. **SQL Editor** ga o'ting va bajaring:

```sql
select cron.schedule(
  'archive-expired',
  '15 3 * * *',
  $$select public.archive_expired();$$
);
```

**Tekshirish:**

```sql
select jobname, schedule from cron.job;
```

### 1.4 Birinchi admin

1. Saytga ro'yxatdan o'ting (lokalda `http://localhost:3000/uz/auth/signup`, keyin productionda).
2. Supabase → **Authentication → Users** → o'z qatoringizdan **UUID** ni nusxalang.
3. **SQL Editor**:

```sql
insert into public.admin_roles (user_id, role) values ('<uuid>', 'admin');
```

Endi saytda `/{til}/admin` ochiladi.

---

## 2. Brevo: haqiqiy xatlar (15 daqiqa)

Supabase'ning o'z xat yuboruvchisi juda cheklangan, shuning uchun Brevo.

1. [brevo.com](https://www.brevo.com) → ro'yxatdan o'ting → **SMTP & API** bo'limi.
2. **SMTP** yorlig'ida: *server*, *port* (587), *login*, *password* ni oling.
3. **Senders** → o'z domeningizni (`topimkon.uz`) qo'shib tasdiqlang (DNS yozuvlari Cloudflare'da kiritiladi — 3-qadamdan keyin qaytib keling).
4. Supabase → **Authentication → Emails → SMTP settings**:
   - Host: Brevo serveri
   - Port: `587`
   - Username / Password: Brevo'dagi qiymatlar
   - Sender: `no-reply@topimkon.uz`, nomi `TopImkon`
5. **Save**.

**Tekshirish:** saytda parolni tiklashni so'rang — xat kelishi kerak (spam papkasini ham ko'ring).

> ⚠️ **Brevo ulanmaguncha** ro'yxatdan o'tish ishlamaydi (tasdiqlash xati kelmaydi).
> Vaqtincha Supabase → **Authentication → Providers → Email → "Confirm email"** ni
> **o'chirib** turing. Brevo ishlagach uni **qayta yoqing** va bitta haqiqiy xat bilan sinang.

---

## 3. Domen va Cloudflare DNS (20 daqiqa)

1. Domenni sotib oling (masalan Namecheap, ~$10/yil) — `topimkon.uz`.
2. [cloudflare.com](https://cloudflare.com) → **Add a site** → domenni kiriting → **Free** tarif.
3. Cloudflare bergan **nameserver** larni domen sotuvchisida ko'rsating.
4. 5-qadamda Netlify bergan manzilni Cloudflare'da **CNAME** qilib qo'shamiz.

---

## 4. Sentry (ixtiyoriy, 10 daqiqa)

1. [sentry.io](https://sentry.io) → bepul **Developer** tarif → **Create project** → **Next.js**.
2. **DSN** ni nusxalang.
3. Keyingi qadamda Netlify'da `NEXT_PUBLIC_SENTRY_DSN` ga qo'yasiz.

DSN bo'lmasa sayt baribir ishlaydi — faqat xatolar yozilmaydi.

---

## 5. Netlify: saytni chiqarish (20 daqiqa)

1. [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. **GitHub** → `Quvonchbek01/TopImkon.uz` ni tanlang.
3. Sozlamalar avtomatik o'qiladi (`netlify.toml`): build `npm run build`, Node 22.
4. **Environment variables** (Site configuration → Environment variables) — quyidagilarni qo'shing:

| Kalit | Qiymat |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://topimkon.uz` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public kalit |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role kalit (faqat server) |
| `NEXT_PUBLIC_SENTRY_DSN` | Sentry DSN (bo'lmasa bo'sh qoldiring) |
| `SENTRY_TRACES_SAMPLE_RATE` | `0` |
| `NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM` | `false` |

> Hech qachon `service_role` kalitini `NEXT_PUBLIC_` bilan boshlamang.

5. **Deploy site** → 3–5 daqiqa. Log'da `✓ Compiled successfully` ko'rinishi kerak.
6. **Domain management → Add a domain** → `topimkon.uz` va `www.topimkon.uz`.
7. Netlify bergan CNAME qiymatini Cloudflare'da qo'shing:
   - `www` → CNAME → Netlify manzili (`xxx.netlify.app`)
   - `@` (root) → Cloudflare "CNAME flattening" ishlatadi.
   - SSL: Cloudflare **Full (strict)**.

**Tekshirish (juda muhim):**

- `https://topimkon.uz/uz` ochiladi
- `https://topimkon.uz/api/health` → `{"status":"ok","db":"ok"}`
- `https://topimkon.uz/sitemap.xml` va `robots.txt` ochiladi
- Kirish, ro'yxatdan o'tish, e'lon sahifasi ishlaydi

---

## 6. Google OAuth (15 daqiqa)

1. [console.cloud.google.com](https://console.cloud.google.com) → yangi loyiha → **APIs & Services → OAuth consent screen** (External) → to'ldiring.
2. **Credentials → Create credentials → OAuth client ID → Web application**:
   - **Authorized JavaScript origins:** `https://topimkon.uz`
   - **Authorized redirect URIs:** `https://<project-ref>.supabase.co/auth/v1/callback`
3. **Client ID** va **Client secret** ni nusxalang.
4. Supabase → **Authentication → Providers → Google** → yoqing, ikkala qiymatni qo'ying → **Save**.

**Tekshirish:** saytda **Google bilan davom etish** → ro'yxatdan o'tadi.

---

## 7. UptimeRobot (5 daqiqa)

Supabase bepul tarifi 1 hafta harakatsiz qolsa to'xtaydi; monitor uni uyg'oq tutadi.

1. [uptimerobot.com](https://uptimerobot.com) → **Add New Monitor**.
2. **Monitor Type:** HTTP(s) → **URL:** `https://topimkon.uz/api/health` → **Interval:** 5 minutes.
3. Alert contact: emailingiz.

---

## 8. Google Search Console (5 daqiqa, launch'dan keyin)

1. [search.google.com/search-console](https://search.google.com/search-console) → **Add property → Domain** → `topimkon.uz`.
2. Cloudflare'da berilgan TXT yozuvini qo'shing.
3. **Sitemaps** → `https://topimkon.uz/sitemap.xml` → **Submit**.

---

## 9. Yangilanishlarni chiqarish

Kod o'zgarganda:

```powershell
git add -A
git commit -m "feat: ..."
git push origin main
```

Netlify o'zi qayta deploy qiladi. **Eslatma:** bepul tarifda har bir deploy kredit
sarflaydi — kuniga bir marta deploy qilishga harakat qiling (batafsil:
`docs/DEPLOY_NETLIFY.md`, `docs/BACKUPS.md`).

---

## 10. Agar biror narsa ishlamasa

| Belgi | Sabab va yechim |
|---|---|
| Deploy "Build failed" | Netlify log'da birinchi xatoni o'qing; lokalda `npm run build` ni sinang |
| Sayt ochiladi, lekin e'lonlar yo'q | `NEXT_PUBLIC_SUPABASE_URL` yoki anon kalit xato |
| "Supabase is not configured" | `.env.local` / Netlify env'da URL va anon kalit yo'q |
| Login ishlamaydi, xat kelmaydi | Brevo SMTP sozlamasi yoki sender tasdiqlanmagan |
| 500 xato faqat server action'da | `SUPABASE_SERVICE_ROLE_KEY` Netlify'da yo'q |
| Supabase "paused" | UptimeRobot monitorini tekshiring; dashboard'da **Restore** bosing |

Yordam: `PROGRESS.md` (holat), `DEFERRED.md` (keyinga qoldirilganlar), `e2e/README.md`
(testlar).
