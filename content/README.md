# Real listings (content work)

Bu papka **haqiqiy e’lonlar** uchun CSV fayllarni saqlaydi. Admin panelda
`/{locale}/admin/import` orqali yuklanadi; import har doim **qoralama (draft)**
yaratadi, e’lon qilish uchun qo’lda **Publish** bosiladi.

`batch-01.csv` va `batch-02.csv` allaqachon production bazaga kiritilgan
(2026-12-04, jami 49 e’lon, hammasi `published` va `verified`). Fayllar keyingi
tahrirlar va zaxira uchun turadi; ularni qayta import qilsangiz, slug takrori
sababli preview xato beradi.

## Qoidalar (PROJECT_SPEC.md §16)

- Har bir e’lonning rasmiy `source_url` va `application_url` si bor.
- Tavsif **o’z so’zimiz bilan**, boshqa saytdan ko’chirilmaydi.
- Deadline faqat rasmiy manbada yozilgan bo’lsa; aks holda `deadline_type = unknown`.
- Uch til: `title_uz/summary_uz`, `_ru`, `_en` — yangi lotin alifbosida (`ö ğ ş ç ’`).
- Sanani yozgandan keyin manba sahifasi yana bir marta tekshiriladi.

## Batchlar

| Fayl | E’lonlar | Tekshirilgan |
|---|---|---|
| `batch-01.csv` | 25 (9 davlat, 10 tur) | 2026-12-04 |
| `batch-01-sources.json` | har bir e’lonning manbasi va dalili | 2026-12-04 |
| `batch-02.csv` | 24 (12 davlat, 13 tur; 1 takror tashlandi) | 2026-12-04 |
| `batch-02-sources.json` | har bir e’lonning manbasi va dalili | 2026-12-04 |

Demo ma’lumotlar 2026-12-04 da production bazadan o’chirildi; saytda 49 real
e’lon bor. Launch darvozasi uchun yana 101 ta kerak.
