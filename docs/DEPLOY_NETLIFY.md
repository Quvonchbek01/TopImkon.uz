# Netlify Free: chegaralar va ehtiyot choralari

> Bu hujjat Netlify'ning **2026-12-04** holatidagi bepul tarifi asosida yozilgan.
> Rais (owner) uchun eng muhim savol: *bepul tarif bizga yetadimi va qachon
> pul to'lash kerak bo'ladi?*

## 1. Bepul tarif nima beradi

| Narsa | Bepul tarif (2026-12-04) |
|---|---|
| Narx | $0 |
| Kredit | **300 kredit/oy** |
| Domen | o'z domeningiz + bepul SSL |
| Deploy preview | cheksiz |
| Server funksiyalari | bor (bizning SSR va server action'lar shu yerda ishlaydi) |
| CDN | global |

## 2. Kredit qanday sarflanadi

| Amal | Kredit |
|---|---|
| Production deploy | 15 |
| Compute (SSR ishlashi) | 10 / GB-soat |
| Traffic (bandwidth) | 20 / GB |
| So'rovlar | 2 / 10 000 so'rov |

**Misol (kichik loyiha uchun):** oyiga 20 deploy (300) — bu allaqachon butun limit.
Shuning uchun:

- **deploy kam bo'lsin** — har push'da emas, ish tugagach bir marta;
- deploy preview'lar ham hisoblanadi (har biri 15 kredit emas, lekin cheklov bor —
  netlify.toml'da faqat kerakli branch'lar uchun build qoldirilgan);
- sayt **statik sahifalarga** tayansin (bizning sahifalar dynamic, shuning uchun
  compute sarfi bor).

## 3. Bizning ehtiyot choralari

1. **`netlify.toml`** da build faqat `main` va preview uchun; boshqa branch'lar uchun
   avtomatik deploy o'chirilgan.
2. **ISR/kesh**: e'lon sahifalari `revalidate` bilan keshlanadi, shuning uchun har
   ko'rish compute sarflamaydi (Stage 12 da tekshiriladi).
3. **Rasmlar**: `next/image` emas, kichik logo `<img>` bilan (transformatsiya krediti
   sarflanmaydi).
4. **UptimeRobot**: 5 daqiqada bir so'rov — oyiga ~8 600 so'rov = ~2 kredit.

## 4. Qachon pul to'lash kerak bo'ladi

| Belgi | Nima qilish |
|---|---|
| Oylik kredit 300 dan oshadi | Netlify **Personal** ($9/oy) yoki **Cloudflare Workers** (bepul 100 000 so'rov/kun) |
| Ko'p trafik, lekin kam deploy | Cloudflare Workers + `@opennextjs/cloudflare` (3 MB limitni tekshirish kerak) |
| Pullik reklama boshlanadi | **Albatta** Netlify'da qolish yoki Cloudflare'ga o'tish (Vercel Hobby tijoriy uchun emas) |

## 5. Cloudflare'ga ko'chish (kelajak uchun)

Bu bosqichda **qilinmaydi** (MVP uchun Netlify tanlangan). Kerak bo'lsa:

1. `npm i -D @opennextjs/cloudflare` va `npx opennextjs-cloudflare build`.
2. Worker hajmini tekshirish: `wrangler deploy --dry-run` (3 MB chegarasi).
3. `NEXT_PUBLIC_*` va `SUPABASE_SERVICE_ROLE_KEY` ni Worker secrets sifatida qo'yish.
4. Domenni Cloudflare Worker'ga ulash (DNS allaqachon Cloudflare'da).

Bu ish `DEFERRED.md` 1.1/6.x da qayd etilgan.
