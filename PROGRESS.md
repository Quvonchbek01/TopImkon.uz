# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 180 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-03
**Current stage:** Stage 10 done (next: Stage 11 — Hardening)
**Release target:** MVP v1.0 (Stages 1-12)

## Stage status

| Stage | Name | Status | Notes |
|---|---|---|---|
| 1 | Foundation + hosting test | done | shell, tokens, i18n in the new Uzbek alphabet, MVP routes, design/contrast page, CI; hosting decision logged |
| 2 | Database schema and security | done | migrations 0001-0005: MVP tables, constraints, triggers, RLS, staff helpers; DB tests pass |
| 3 | Seed data and helpers | done | 40 demo listings + translations, Supabase clients, Zod schemas, `/api/health`, pg_cron archive job |
| 4 | Auth, profile, onboarding | done | email/password, Google button, reset, session proxy, 3-step onboarding, profile, export, delete |
| 5 | Search backend and URL filters | done | 0007: `normalize_uz`, search-vector triggers, 10 filters, facets, keyset cursor, lifecycle; p95 235 ms |
| 6 | Explore and Home UI | done | quick chips, filter sheet/sidebar, sort, infinite scroll, OpportunityCard, Home sections; browser-verified |
| 7 | Detail page and eligibility | done | 0008 + 0009; `checkEligibility` + shared fixture; detail page, checklist, countdown, markdown, JSON-LD/hreflang; Lighthouse SEO 100 |
| 8 | Saved, suggest, report | done | save/unsave + `/saved`; `/suggest`; report dialog + daily limit; 0010 `reported_hold`; 0011 search `ids` |
| 9 | Admin panel (core) | done | 0012 `staff_role()`; guarded `/{locale}/admin`; dashboard; listing CRUD with translation tabs, alphabet warning; reports + suggestions queues; audit log |
| 10 | CSV import and Telegram post generator | done | `/admin/import` (template + 100-row sample download, row-by-row preview, duplicates, valid-only commit as drafts); `/admin/telegram` (1-5 listings, uz/ru/en, copy); pure modules `src/lib/import`, `src/lib/telegram` with tests |
| 11 | Hardening | next | |
| 12 | Deployment and launch | todo | |
| 13-17 | Plus (tracker, notifications, saved searches, For You, abuse protection/analytics) | blocked until MVP launch | |
| L1 | TopImkon Assistant (voice + text, platform actions, web research) | Later: blocked until Plus done | |

## Content launch gate (owner updates)

- Published real listings: 0 / 150
- Types covered: 0 / 10
- Verified in last 30 days: 0%
- Demo data deleted: no

## Key decisions since Stage 6 (full log: PROJECT_SPEC.md section 18)

- Stages 7-9: see the log — TypeScript eligibility only, RPC view counter, small
  safe Markdown parser, `reported_hold` trigger, search RPC `ids` for `/saved`,
  `staff_role()` as the single admin check, roles written only in SQL.
- Stage 10: the CSV file is parsed twice — in the browser for the live preview
  and again on the server before committing — so a modified client cannot push
  invalid rows. Imports are all-or-nothing (rollback on the first failure).
- Stage 10: template and sample are generated from one builder; a `;;` comment
  line at the top explains the format and is skipped by the parser; the BOM is
  at the very start (needed for Excel with Uzbek letters).
- Stage 10: a row with an existing slug is skipped (reported as "skipped"), not
  overwritten; missing organizations are created by name (case-insensitive).
- Stage 10: the Telegram text is a pure function (`src/lib/telegram/post.ts`);
  fixed words come from the message files (new alphabet), titles are shortened
  at word boundaries and long texts are split with part numbers.
- Stage 10: `isoDateSchema` now rejects real impossible dates (e.g. 2027-13-45).
- Stage 10: `'use server'` files export only async functions; shared constants
  live in plain modules (`telegram-limits.ts`, `import/`).

## Known issues / open items

- **Hosting deployment not executed** (needs the owner's accounts; Stage 12).
- `/dev/design` must be removed or protected before launch (Stage 11).
- Import uses one insert per 100 rows and an organization lookup per unique
  name; fine for the 150-listing launch target, revisit for bulk re-imports.
- Telegram posts are copied by hand (automation is LATER, per the spec).
- Google OAuth and Brevo SMTP are coded but untested locally (no credentials).
- The local Supabase CLI is newer than the committed `database.types.ts`
  generator format; edit that file by hand when a migration changes types.

## How to run the project

```powershell
npm install
Copy-Item .env.example .env.local   # add the Supabase URL and keys
npm run supabase:start              # Docker Desktop must be running
npm run db:reset                    # migrations 0001-0012 + 40 demo listings
npm run dev                         # http://localhost:3000 -> /uz
npm run check                       # typecheck + lint + i18n + tests + Prettier
npm run build                       # production build (webpack)
```

Health check: `curl http://localhost:3000/api/health` -> `{"status":"ok","db":"ok"}`.
Low-RAM Windows: `$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build`.
First admin: README, section "First admin" (SQL editor insert into `admin_roles`).

## Verification log (latest first)

**Stage 10, 2026-12-03.** `npm run check` passes with **239 tests** (24 files);
webpack build passes. New pure tests: CSV reader (quotes, escaped quotes,
multi-line cells, BOM, comments, unclosed quote), row validation (every error
type), in-file duplicates, the 100-row sample (92 valid / 8 errors on the right
rows), the Telegram text (emoji, deadline/rolling/unknown/closed, long title
shortening, part splitting, 4096 characters, all three locales). Browser check
(production build, editor account): `/uz/admin/import` shows the template and
sample downloads; uploading the 100-row sample previews "100 qator … 8 tasida
xato bor" with the exact error lines and offers "92 töğri qatorni import qiliş";
committing creates 92 drafts (visible under Drafts) and writes one audit entry;
`/uz/admin/telegram` generates a post for two selected listings with emoji,
facts and the site link, and the copy button works. No console errors.

**Stage 9, 2026-12-03.** Guarded admin (guest -> login, non-staff -> profile
notice), dashboard, listing create/publish/archive, queues, audit log, alphabet
warning; 212 tests.

**Stage 8, 2026-12-03.** Save/unsave with optimistic UI, `/saved`, report and
suggest forms, daily limit, `reported_hold`; 193 tests.

**Stage 7, 2026-12-03.** Detail page, checklist, closed/archived/404 states,
JSON-LD/hreflang; Lighthouse SEO 100 / A11y 100 / BP 100.

**Stages 5-6, 2026-12-02/03.** Search p95 235 ms; typo and alphabet fixtures;
Explore and Home verified. **Stage 4:** auth, reset, delete verified with Mailpit.

## Next stage

Stage 11 - Hardening (SEO, performance, accessibility, security, end-to-end tests).
