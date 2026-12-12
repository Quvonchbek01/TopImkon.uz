# PROGRESS.md — current project state

> Keep this file short (target ≤100 lines). Update only current state; put durable product rules in `PROJECT_SPEC.md` and technical details in `ARCHITECTURE.md`.

**Last reconciled:** 2026-12-12 (type landing pages + search-visibility fix + structured data)  
**Release:** MVP, Stage 12 deployed; launch gate not yet met.  
**Production:** https://topimkon.uz (Netlify + production Supabase).

## Current truth

- Brevo SMTP: **configured**.
- Production Supabase: **connected**; project ref `grqowerwtulrsgyrvpxa`.
- Google OAuth: **configured/completed** (owner-confirmed).
- Sentry: optional; **LATER**, not an MVP blocker.
- Required MVP content: **at least 150 published real opportunities** (no upper limit).
- **Live DB 2026-12-08** (read-only production query): **48 published** + 1 archived, all real (`is_demo = false`). Of the 48, **43 are still open** and 5 have passed deadlines (they still show in search while lifecycle catches up).
- Types: **13 of 14** have listings; only `grant` is missing. Countries: 15. All 48 have a source link and an application link, and all 48 were verified within the last 30 days.
- **Gap to the gate: 102 more published listings** (48 → 150). Adding `grant` listings also completes the 14/14 type coverage.
- Home "at a glance" numbers are now **live** from the database (count, countries, type count); message values (`trust*Value`) are only fallbacks.
- Local `content/real/` CSVs hold 49 unique listings from 2026-12-04; production now has 48 published + 1 archived after later edits.
- **`content/real/batch-03.csv`** (2026-12-08): 1 verified `grant` — "Land of Startups 2027" (IT Park, deadline 2027-06-30; [source](https://soliq.gov.uz/en/digital/news/view/241589)).
- **`content/real/batch-04.csv`** (2026-12-08): 2 verified scholarships for Uzbek citizens, both checked on the official page: Gates Cambridge 2027–28 (UK, PhD/master, closes 2026-12-09) and Aalto Excellence 2027 (Finland, tuition waiver, 2027-01-05).
- **Source of new batches:** `intake.uz` lists scholarships open to Uzbek citizens and labels each with its official source and check date. It is a discovery aid only — every batch row must be confirmed on the official site before import.
- **SEO structured data (2026-12-12):** every page now ships `Organization` + `WebSite` JSON-LD (`lib/seo/structured-data.ts`) with the brand name `TopImkon.uz`, the `alternateName` spellings and an internal `SearchAction`; the detail page adds a `BreadcrumbList`, and Explore/Home add an `ItemList` of their visible listings (`hitTitle` in `lib/search/display.ts`). Robots directives rich-result ready (`max-image-preview:large`). Google Search Console token is optional via `GOOGLE_SITE_VERIFICATION` (`.env.example`). Brand-query recognition still depends on GSC submission + backlinks (owner task).

## Stage status

| Stage | Scope | Recorded status |
|---|---|---|
| 1–11 | Foundation through hardening | Done in prior progress log |
| 12 | Deployment | Deployed; launch gate remains |
| 13–17 | PLUS: tracker, notifications, saved searches, For You, abuse protection/analytics | Not started; blocked until MVP launch |
| L1 | TopImkon Assistant | LATER; prerequisites in `PROJECT_SPEC.md` §19 |

## MVP audit (2026-12-08)

Fixed in this pass:
- **Static pages were placeholders** — `/about`, `/privacy`, `/terms`, `/contact` now have real uz/ru/en text (`InfoPage`, `fill-static-pages.mjs`). Placeholder components deleted.
- **Contact email** = `support@topimkon.uz` (owner, routing exists). Shown as a `mailto:` link.
- **Signup consent line** under the Google button linking Terms + Privacy.
- **Loading skeletons** added for Home (`(public)/loading.tsx`), detail (`opportunities/[slug]/loading.tsx`) and Saved. Explore already had one. Error boundary and every empty state were already present.

Verified on production: all routes answer, search works in uz/ru/en and with legacy spellings, detail page has canonical/hreflang/JSON-LD/OG, sitemap and health OK.

Blocked (not code): DB integration + RLS tests need Docker (local Supabase not running). Owner-only: signup email confirmation, Google sign-in, password reset, UptimeRobot, Search Console, mobile Lighthouse.

## Uzbek Cyrillic interface (owner, 2026-12-08)

- **The Cyrillic UI locale is `uz-Cyrl`** (route `/[locale]/uz-Cyrl`, ~791 translated keys, `lang="uz-Cyrl-UZ"`). Cyrillic is only an *Uzbek* script: `uz` (new Latin alphabet), `ru` and `en` are unchanged.
- **A locale code is passed to `Intl` verbatim, so it must be a valid BCP 47 tag.** The original `uz_cyrl` code (underscore) is invalid: the previous `htmlLang` remap in `request.ts` fixed `Intl` but broke client-side navigation — next-intl v4 derives every `Link`/`form` URL prefix from the resolved locale, so pages emitted `/uz-Latn-UZ/...` and the middleware answered "Sahifa topilmadi". Fixed (2026-12-12) by making the Cyrillic locale code `uz-Cyrl` and returning it unchanged from `request.ts`; `htmlLang` in `routing.ts` still supplies the full tags (`uz-Latn-UZ`, `uz-Cyrl-UZ`, `ru-RU`, `en-US`) for `<html lang>`, the switcher and `hreflang`.
- **Content column:** migration `0016` added the locale; migration `0017` renames `uz_cyrl` → `uz-Cyrl` in `opportunity_translations.locale` and `profiles.preferred_locale`. Admin form tabs and sitemap include the locale. Old `/uz_cyrl/...` links 308-redirect to `/uz-Cyrl/...` (`proxy.ts`).
- **Translations are written by hand** (`src/messages/uz-Cyrl.json`), not machine-transliterated: a letter-by-letter pass corrupted English words ("Chalmers" → "Çalmers").
- **Proxy speed fix:** the middleware no longer calls Supabase for anonymous visitors (no auth cookie ⇒ nothing to refresh), removing ~400–700 ms per page. Measured before the fix: `/uz` 2.9 s cold, 1.2–1.3 s warm.

## Search visibility fix (2026-12-12)

Google dropped the site while the deployed build rendered every internal `Link`
as `/uz-Latn-UZ/...` (the `htmlLang` tag leaked into the URL prefix); the
middleware answered 404, so the crawl saw a site of dead links.

Fixed in code:
- `src/lib/i18n/legacy-paths.ts` (tested): `/uz-Latn-UZ*` → 308 `/uz*`, and the
  existing `/uz_cyrl*` → 308 `/uz-Cyrl*`. A 404 on an indexed URL is what
  removed the pages.
- `src/lib/i18n/alternates.ts` (tested): one source of truth for the canonical
  URL and `hreflang`. The cluster now includes `uz-Cyrl` and `x-default` (it
  omitted `uz-Cyrl`, which is enough for Google to discard the whole cluster),
  and it is shared by the home, explore, static and listing pages **and**
  `sitemap.xml`.

**Owner action still required (not code):** in Google Search Console verify the
domain, submit `https://topimkon.uz/sitemap.xml`, then use *URL inspection →
Request indexing* for `/uz`, `/uz/explore` and a few listing URLs; read *Page
indexing* for `404` / "Duplicate, Google chose a different canonical".

## Type landing pages for search (2026-12-12)

A query string is not a separate URL for Google, so `/explore?type=fellowship`
could never rank on its own. Added one crawlable path per type —
`/explore/fellowship` (`src/lib/opportunity/type-path.ts`, tested) — each with its
own `<h1>`, title (`TopImkon {type}`), description, `ItemList` + `BreadcrumbList`
JSON-LD, and a type fixed by the path the client cannot toggle off. Explore and
the Home shortcuts now link to these paths, `BrowseByType` is the crawlable hub,
and `sitemap.xml` lists all 14 types × 4 locales.

Verified against production that `?type=` and `?q=` already filter server-side
(fellowship→4, internship→5, stipendiya→38, invalid type→all, `zzz`→0); the
landing pages add an *indexable* URL, not new filtering. Owner action: submit the
updated sitemap, then *URL inspection → Request indexing* for
`/uz/explore/fellowship` (Google indexing takes days–weeks).

## Known open items to verify / finish

### Known bug: Explore filters do not apply in the browser (reported 2026-12-12; fix later)

Owner reports the filters on the live site "do not work at all". Server-side
filtering is NOT the cause — verified on production: `/uz/explore?q=fellowship`
→ 10, `?q=stipendiya` → 38, `?q=grand` → 7, `?type=fellowship` → 4,
`?type=internship` → 5, `?type=fellowship,scholarship_master` → 20, invalid
`?type` → dropped (shows all), `?q=zzz` → 0. A direct URL therefore renders the
right set; the fault is **client-side, after hydration**.

Prime suspects (not yet debugged):
- `src/components/explore/explore-client.tsx` — the filter "override" pinned to
  the URL key plus the `history.replaceState` + react-query refetch path: a chip
  tap may not refetch, or the refetch is suppressed by `staleTime`/`initialData`.
- `src/components/explore/explore-panels.tsx` — a chip/checkbox `onChange`
  handing back a stale `filters` object.
- `useSearchParams()` + `history.replaceState` not re-rendering, so the visible
  UI and the query key diverge.

Fix later: reproduce in the browser first, then trace one chip tap through
`applyFilters` → `buildSearchRpcParams` → the `search_opportunities` RPC.

1. Reach **≥150 published real opportunities** (now 48). Content requirements already met: every listing has official source + application links, 13/14 types (≥10 required), 48/48 verified within 30 days. Only volume and a few `grant` listings remain.
3. Confirm UptimeRobot (or equivalent) is monitoring `/api/health` and that Search Console sitemap submission is complete. The previous log did not establish completion.
4. Re-run launch checks on production: signup + email confirmation, Google sign-in, password reset, admin permissions, Explore filters, detail links, sitemap/robots, mobile layout, and health endpoint.
5. Re-measure mobile Lighthouse on the live site. Previous recorded scores were Home 84, Explore 71, Detail 72; these are historical measurements, not current results.
6. Recheck the current `npm run check`, build, DB integration tests and E2E results after the latest changes.

## Production facts from the last deployment record

- Host: Netlify Free; domain `topimkon.uz`; `www` redirects to apex.
- Database: Supabase project `grqowerwtulrsgyrvpxa`, region `eu-central-1`.
- Last recorded remote migrations: 15 (0001-0015; verified 2026-12-08).
- Auth email: Brevo SMTP, sender `no-reply@topimkon.uz` (owner reconfirmed configured).
- Google OAuth: owner reconfirmed complete.
- Demo data: previously deleted; re-verify before launch.

## Local development (verify script names against `package.json`)

```powershell
npm install
Copy-Item .env.example .env.local
npm run supabase:start
npm run db:reset
npm run dev
```

Useful checks recorded in the project: `npm run check`, `npm run build`, `npm run test:e2e`. E2E requires the local Supabase stack and a production build.

## Next action

**Content is the only blocker** (48 → 150). Batches ready to import: `batch-03.csv` (1 grant) and `batch-04.csv` (2 scholarships). Then:

1. Import + publish each batch at `/{locale}/admin/import`.
2. Continue batches via `intake.uz` (open to Uzbek citizens, source + check date on each card), **confirming every row on the official site** before writing. Candidates already checked: EPFL Master Excellence Fellowship (CH, master, 2026-12-15), Harvard/Princeton/Yale/MIT/Amherst need-based aid (bachelor, Jan 2027), KAUST fellowship (master, 2027-01-03), Russian Government Quota (bachelor/master, 2026-12-15).
3. Owner-only checks: signup/email confirmation, Google sign-in, password reset, UptimeRobot, Search Console, mobile Lighthouse.

The launch checklist is in `docs/LAUNCH_CHECKLIST.md`. Do not start PLUS until every MVP launch gate is met.
