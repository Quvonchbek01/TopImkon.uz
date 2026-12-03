# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 120 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-03
**Current stage:** Stage 7 done (next: Stage 8 — Saved items, suggest, report)
**Release target:** MVP v1.0 (Stages 1-12)

## Stage status

| Stage | Name | Status | Notes |
|---|---|---|---|
| 1 | Foundation + hosting test | done | app shell, tokens, i18n in the new Uzbek alphabet, MVP routes, design/contrast page, CI; hosting decision logged |
| 2 | Database schema and security | done | migrations 0001–0005: MVP tables, constraints, triggers (`uzbekistan_eligible`, `saves_count`, signup, daily limits), RLS and staff helpers; DB tests pass |
| 3 | Seed data and helpers | done | 40 demo listings + 120 translations, Supabase clients, Zod schemas, `/api/health`, temporary `/explore`, pg_cron archive job |
| 4 | Auth, profile, onboarding | done | email/password, Google button, reset + update-password page, session proxy, 3-step onboarding, full profile, export, delete; post-audit fixes applied |
| 5 | Search backend and URL filters | done | migration 0007: `normalize_uz`, trigger-maintained `search_text`/`search_vector`, 10 filters, facets, keyset cursor, lifecycle, eligibility pre-filter; URL parser/serializer; 31 DB/search tests; p95 235 ms |
| 6 | Explore and Home UI | done | Explore: quick chips, bottom sheet + desktop sidebar, active chips, sort, infinite scroll, skeleton/empty/error; OpportunityCard (DESIGN 6.2); Home hero + closing-soon + featured; browser-verified |
| 7 | Detail page and eligibility | done | migration 0008 (eligibility fields in search) + 0009 (view RPC); `checkEligibility` + shared-fixture test; detail page with facts, countdown, checklist, markdown, documents, similar, JSON-LD/hreflang, sticky bar; Lighthouse SEO 100 |
| 8 | Saved, suggest, report | todo | |
| 9 | Admin panel (core) | todo | |
| 10 | CSV import and Telegram post generator | todo | |
| 11 | Hardening | todo | |
| 12 | Deployment and launch | todo | |
| 13-17 | Plus (tracker, notifications, saved searches, For You, abuse protection/analytics) | blocked until MVP launch | |
| L1 | TopImkon Assistant (voice + text, platform actions, web research) | Later: blocked until Plus done and decisions logged | |

Status values: todo / in progress / Part A done / done.

## Content launch gate (owner updates)

- Published real listings: 0 / 150
- Types covered: 0 / 10
- Verified in last 30 days: 0%
- Demo data deleted: no

## Key decisions (short; full log in PROJECT_SPEC.md section 18)

- Production host: **Netlify Free**; Vercel Hobby for development/previews only;
  Cloudflare Workers not selected (size risk, OpenNext/Next 16 unverified).
- `deadline_type` default is `unknown`, never `fixed`.
- `opportunities.organization_id` is required (PROJECT_SPEC section 5), even
  though the v2 sample leaves it nullable.
- `is_admin()` is admin-only; `is_staff()` (admin + editor) guards listing,
  report and suggestion writes.
- Direct reads allow published and archived rows; the Stage 5 search function
  keeps archived rows out of lists.
- CEFR is stored as a number 1–6 (A1–C2).
- `archive_expired()` uses the Asia/Tashkent calendar date; `pg_cron` runs it
  daily at 03:15 UTC (08:15 Tashkent).
- Production builds use webpack (`next build --webpack`); dev uses Turbopack
  (Next 16.4 Turbopack production failed on this graph).
- Skipping onboarding marks it completed; the profile stays editable.
- Profile country pickers use a curated ISO list; the database accepts any code.
- Avatar = the Google account picture (written by the signup trigger); no upload
  in MVP, the initial letter is the fallback.
- Auth callback accepts `?code=` (PKCE) and `?token_hash=&type=` (custom email
  templates); expired/invalid links return to login with a message.
- A `{ test: 'none' }` certificate means "no certificate" and earns no
  completeness points.
- Search URL keys are `q`, `type`, `level`, `field`, `country`, `region`,
  `funding`, `deadline`, `from`, `to`, `test`, `score`, `mode`, `eligible`,
  `verified`, `closed`, `sort`, `cursor`. Invalid values are dropped, not
  rejected, so a shared link always renders.
- `search_opportunities(jsonb)` returns one JSON object: `rows`, `total`,
  `facets`, `next_cursor`. The cursor is a base64url JSON object in the URL.
- `search_text` is one canonical lower/unaccented copy; `search_vector` is
  weighted. Triggers keep both fresh on opportunity, translation and
  organization-name changes; counter-only updates skip the rebuild.
- The eligibility pre-filter is deliberately permissive: missing profile data
  (or a guest) keeps every listing. The full `checkEligibility` (Stage 7) makes
  the final decision in TypeScript.
- Next.js 16 uses `src/proxy.ts` (renamed from `middleware.ts`); locale routing only.
- **Uzbek alphabet:** all UI text uses the new Latin alphabet (ö ğ ş ç,
  apostrophe ’; law No. O‘RQ-1184). `npm run i18n:check` rejects the old forms in
  `uz.json`. Search will accept old and new spellings through `normalize_uz`
  (Stage 5); listing text is never auto-converted.
- The v2 documents are the source of truth; the v1 implementation is archived at tag
  `archive/v1-stage1-2` (commit `58b8fec`) and is not used.

## Known issues / open items

- **Actual hosting deployment not executed.** Stage 1 built and measured the app
  locally; deploying to Vercel Hobby and Netlify needs the owner's accounts
  (or tokens). The decision is logged; the deploy is the first item to verify in
  Stage 12 or as soon as an account is available.
- Home closing-soon/featured strips depend on the Explore data layer (Stage 6).
- `/dev/design` must be removed or protected before launch (Stage 11).
- No admin panel, CSV import or Telegram generator yet (Stages 9–10).
- The detail page (`/opportunities/[slug]`) is done (Stage 7); it needs real
  listings in Stage 9-10 to look complete (demo rows are short).
- The view counter is approximate (one increment per browser session per
  listing, atomic RPC). It is not unique-visitor analytics; Stage 17 covers that.
- Save/unsave buttons are not wired yet: cards show no bookmark until Stage 8.
- Google OAuth and Brevo SMTP are coded but **untested** locally (no credentials).
  The README has the setup; local email uses Supabase Mailpit, confirmations off.
- Password reset is verified end to end locally through Mailpit (email → callback
  → new password); production delivery still needs Brevo configured.
- No first admin row exists yet; the README documents the SQL bootstrap.

## How to run the project

```powershell
npm install
Copy-Item .env.example .env.local   # add the Supabase URL and keys
npm run supabase:start              # Docker Desktop must be running
npm run db:reset                    # migrations 0001–0009 + 40 demo listings
npm run db:types                    # regenerate src/lib/database.types.ts
npm run dev                         # http://localhost:3000 -> /uz
npm run check                       # typecheck + lint + i18n + tests + Prettier
npm run bench:search                # search latency, p95 on the seed data
npm run build
```

Health check: `curl http://localhost:3000/api/health` → `{"status":"ok","db":"ok"}`.
On a low-RAM Windows machine: `$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build`.

Verification on 2026-12-02: signup → onboarding → profile worked end to end in the
browser; the profile saved, the completeness bar showed 97%, JSON export returned
200 with the profile/saved/reports/suggestions, sign-out and login worked, and
account deletion removed the auth user and profile. A guest visiting `/uz/profile`
was redirected to login with `?next=/uz/profile` and returned there after login.
Theme and language switching worked. The post-Stage-4 audit added the
update-password page, `token_hash` callback support, the avatar picture and the
"no certificate" marker. Browser check on 2026-12-02: a fresh user signed up,
finished onboarding, saved the profile (47%), set a certificate to "none" (score
and date fields hidden, no completeness points), requested a real reset email
(Mailpit), followed its link through the callback, saved a new password, signed
out and logged in with it; a guest opening `/uz/auth/update-password` was sent to
login with `?next=`. Test accounts were deleted afterwards. `typecheck`, lint,
i18n (268 keys × 3), Prettier, the webpack production build and **73 tests**
(9 database tests) pass.

Stage 5 verification on 2026-12-02: `npm run db:reset` applies migration 0007 and
re-seeds 40 listings; every listing has `search_text`. The SQL fixture suite
proves: "scolarship" and "stipendya" return relevant rows; `özbekiston`,
`oʻzbekiston`, `o'zbekiston` and `ozbekiston` return the same IDs; the closed
Warsaw listing is hidden by default and shown with "include closed"; the archived
listing never appears; all 10 filters, three sorts, facets and keyset pagination
work; the eligibility pre-filter keeps a bachelor UZ user on the UZ-only grant
and drops master-only rows. `npm run bench:search` over 200 requests:
**p50 75.7 ms, p95 235.0 ms, p99 303.5 ms** (target p95 < 400 ms). `npm run check`
passes with **117 tests** (31 database/search tests); the webpack build passes.

Stage 6 verification on 2026-12-03 (browser): `/uz/explore` renders the search
field, quick chips, sort menu and results grid with no console errors. Quick
chips rewrite the URL (`?funding=fully_funded&deadline=week`); the mobile bottom
sheet opens with all ten filter groups, and four filters (master type, fully
funded, Europe, next 3 months) combine in one session → 1 matching result; "Show
N results" closes the sheet. Sort (`?sort=newest`) and infinite scroll (38/38
cards) work. Typo "scolarship" → 9 results; all four alphabet spellings →
identical 3 results; closed Warsaw hidden by default and shown with `closed=1`.
`/uz` home shows the hero, type shortcuts, closing-soon strip and featured with
no console errors. `npm run check` passes with **124 tests**; the webpack build
passes.

Stage 7 verification on 2026-12-03: migration 0009 applied locally; the
view-counter DB test proves a guest can increment a published row, a draft row
stays at 0, and a guest still cannot update `opportunities` directly. In the
browser (`npm run start`, production build): `/uz/opportunities/<slug>` renders
the key facts, the 20-day countdown, the markdown description, documents and
similar cards with no console errors; a guest sees the "Moslik" card with
"Bepul hisob yaratish / Kiriş"; a logged-in user with a profile sees the 7/7
ring, "Sizga mos" and "barcha talablarga javob berasiz". A closed listing shows
"Bu imkoniyat yopilgan (30-noyabr, 2026)", "Yopilgan" in the countdown and **no
Apply button**; an archived listing shows its banner and `noindex, follow`; an
unknown slug renders the listing 404 page "Imkoniyat topilmadi". The HTML
carries `<link rel="canonical">`, three `hreflang` alternates and a valid
`EducationalOccupationalProgram` JSON-LD block. Lighthouse on the detail page:
**SEO 100, Accessibility 100, Best Practices 100** (desktop emulation; the
report tool does not emulate a phone). `npm run check` passes with **181 tests**
(18 files) and the webpack build passes.

## Next stage

Stage 8 — Saved items, suggest, report.
