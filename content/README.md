# Real listings (content work)

Bu papka **haqiqiy e’lonlar** uchun CSV fayllarni saqlaydi. Admin panelda
`/{locale}/admin/import` orqali yuklanadi; import har doim **qoralama (draft)**
yaratadi, e’lon qilish uchun qo’lda **Publish** bosiladi.

## Qoidalar (PROJECT_SPEC.md §16)

- Har bir e’lonning rasmiy `source_url` va `application_url` si bor.
- Tavsif **o’z so’zimiz bilan**, boshqa saytdan ko’chirilmaydi.
- Deadline faqat rasmiy manbada yozilgan bo’lsa; aks holda `deadline_type = unknown`.
- Uch til: `title_uz/summary_uz`, `_ru`, `_en` — yangi lotin alifbosida (`ö ğ ş ç ’`).
- Sanani yozgandan keyin manba sahifasi yana bir marta tekshiriladi.

## Batchlar

| Fayl | E’lonlar | Tekshirilgan |
|---|---|---|
| `batch-01.csv` | 1 (CERN Summer Student Programme 2027) | 2026-12-04 |

Faylni import qilishdan oldin test yozib o’tirish shart emas: `npm test` dagi
import testlari parserning o’zini qoplaydi; yangi batchni preview ekranida
ko’rish kifoya.
