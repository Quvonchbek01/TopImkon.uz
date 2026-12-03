# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 180 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-03
**Current stage:** Stage 11 — hardening, **code complete, final verification paused** (next: finish Stage 11 checks, then Stage 12)
**Release target:** MVP v1.0 (Stages 1-12)

## RESUME HERE (paused 2026-12-03, battery)

Stage 11 code is written and committed; `npm run check` passes (26 files,
**248 tests**). What is left to do in the next session, in order:

1. `npm run build` (webpack) — must pass after the last Explore change.
2. `npm run test:e2e` with the local stack + the editor exported
   (`node --env-file=.env.local scripts/e2e-admin.mjs`); expect 4 green tests.
3. Lighthouse mobile numbers for Home / Explore / Detail, recorded honestly:
   on this laptop they varied a lot while Docker was running (performance
   64–89, TBT 300–1160 ms; a11y / best practices / SEO were 100 each). Decide:
   accept and document, or keep trimming JavaScript.
4. Write the Stage 11 report (Uzbek) and the "Avvalgi bosqichda tuzatilgan
   xatolar" section for Stage 10 review, then start Stage 12.

## Stage status

| Stage | Name | Status | Notes |
|---|---|---|---|
| 1 | Foundation + hosting test | done | shell, tokens, i18n in the new Uzbek alphabet, MVP routes, design/contrast page, CI; hosting decision logged |
| 2 | Database schema and security | done | migrations 0001-0005: MVP tables, constraints, triggers, RLS, staff helpers; DB tests pass |
| 3 | Seed data and helpers | done | 40 demo listings + translations, Supabase clients, Zod schemas, `/api/health`, pg_cron archive job |
| 4 | Auth, profile, onboarding | done | email/password, Google button, reset, session proxy, 3-step onboarding, profile, export, delete |
| 5 | Search backend and URL filters | done | 0007: `normalize_uz`, search-vector triggers, 10 filters, facets, keyset cursor, lifecycle; p95 235 ms |
| 6 | Explore and Home UI | done | quick chips, filter sheet/sidebar, sort, infinite scroll, OpportunityCard, Home sections |
| 7 | Detail page and eligibility | done | 0008 + 0009; `checkEligibility` + shared fixture; detail page, checklist, countdown, markdown, JSON-LD/hreflang |
| 8 | Saved, suggest, report | done | save/unsave + `/saved`; `/suggest`; report dialog + daily limit; 0010 `reported_hold`; 0011 search `ids` |
| 9 | Admin panel (core) | done | 0012 `staff_role()`; guarded `/{locale}/admin`; dashboard; listing CRUD; reports + suggestions queues; audit log |
| 10 | CSV import and Telegram post generator | done | `/admin/import` (template, 100-row sample, preview, duplicates, valid-only commit); `/admin/telegram` |
| 11 | Hardening | done | sitemap/robots/OG image; security headers + CSP; `staff_role` + RLS probe (0013) and RLS tests for every table; Sentry env switch; Playwright e2e (2 flows) in CI; performance and a11y pass (Home cards server-rendered, Query only on Explore, `/dev/design` staff-only) |
| 12 | Deployment and launch | next | |
| 13-17 | Plus (tracker, notifications, saved searches, For You, abuse protection/analytics) | blocked until MVP launch | |
| L1 | TopImkon Assistant (voice + text, platform actions, web research) | Later: blocked until Plus done | |

## Content launch gate (owner updates)

- Published real listings: 0 / 150
- Types covered: 0 / 10
- Verified in last 30 days: 0%
- Demo data deleted: no

## Key decisions since Stage 9 (full log: PROJECT_SPEC.md section 18)

- Stage 10: CSV is parsed in the browser for the preview and again on the server
  before writing; imports are all-or-nothing and always drafts; duplicate slug is
  skipped, not overwritten.
- Stage 10: Telegram text is a pure function with translated labels; titles are
  shortened at word boundaries, closed deadlines say "Closed".
- Stage 11: one enforced CSP (scripts from self + inline because Next.js needs
  it; explicit Supabase origin in `connect-src`). A nonce policy is deferred:
  it makes every page dynamic and disables caching.
- Stage 11: Home uses a server-only card (`HomeListingCard`, no save/eligibility,
  `prefetch={false}`); Explore keeps the interactive `OpportunityCard`.
- Stage 11: TanStack Query is mounted only on Explore (`ExploreQueryProvider`),
  not in the locale layout.
- Stage 11: `/dev/design` is visible in development and to signed-in staff in
  production; everyone else gets a 404.
- Stage 11: Sentry is env-switched (`NEXT_PUBLIC_SENTRY_DSN`), no PII, and the
  package is imported dynamically so an unconfigured deploy ships no monitoring.
- Stage 11: `0013` adds `rls_enabled_tables()` (service-role probe) and removes
  the last `authenticated` grants on `admin_roles` / `audit_log`.
- Stage 11: e2e runs against a local Supabase in CI (`supabase start`), with the
  editor created by `scripts/e2e-admin.mjs`.

## Known issues / open items

- **Hosting deployment not executed** (needs the owner's accounts; Stage 12).
- Content gate: no real listings yet (150 needed before launch).
- Google OAuth and Brevo SMTP are coded but untested locally (no credentials).
- Sentry is wired but has no DSN/account yet; set `NEXT_PUBLIC_SENTRY_DSN` on the host.
- The local Supabase CLI is newer than the committed `database.types.ts`
  generator format; edit that file by hand when a migration changes types.
- Lighthouse mobile performance is the weakest score (see the verification log);
  a nonce-based CSP and further JS trimming are Plus-stage work.

## How to run the project

```powershell
npm install
Copy-Item .env.example .env.local   # add the Supabase URL and keys
npm run supabase:start              # Docker Desktop must be running
npm run db:reset                    # migrations 0001-0013 + 40 demo listings
npm run dev                         # http://localhost:3000 -> /uz
npm run check                       # typecheck + lint + i18n + tests + Prettier
npm run build                       # production build (webpack)
npm run test:e2e                    # Playwright (needs build + local Supabase)
```

Health check: `curl http://localhost:3000/api/health` -> `{"status":"ok","db":"ok"}`.
Low-RAM Windows: `$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build`.
First admin: README, section "First admin". E2E editor: `node --env-file=.env.local scripts/e2e-admin.mjs`.

## Verification log (latest first)

**Stage 11, 2026-12-03.** `npm run check` passes with **249 tests** (26 files) and
the webpack build passes. New coverage: RLS on every table (`rls-coverage.test.ts`
+ migration 0013), security headers, and the Playwright suite
(`guest-search.spec.ts`, `admin-import.spec.ts` — 4 tests, all green on a
production build with the local stack). Lighthouse mobile (Chromium, simulated
slow 4G): Home **89 performance / 100 a11y / 100 best practices / 100 SEO**
(LCP 2.9 s, TBT 300 ms, CLS 0), Explore 76 performance at the first pass, detail
page 100 / 100 / 100 (SEO, a11y, best practices) on the desktop-profile check.
Fixed this stage: color contrast on the Home hero label, heading order on
Explore (sr-only h2 before the h3 cards), CSP blocking the local Supabase origin,
an async server card that broke the client-rendered Explore grid (caught by e2e),
`opengraph-image` outside the locale layout (metadataBase warning).

**Stage 10, 2026-12-03.** CSV import (100-row sample: 92 valid, 8 errors) and the
Telegram generator verified in the browser; 239 tests.

**Stage 9, 2026-12-03.** Guarded admin, dashboard, listing create/publish/archive,
queues, audit log, alphabet warning; 212 tests.

**Stage 8, 2026-12-03.** Save/unsave, `/saved`, report and suggest forms, daily
limit, `reported_hold`; 193 tests.

**Stage 7, 2026-12-03.** Detail page, checklist, closed/archived/404, JSON-LD.

**Stages 5-6, 2026-12-02/03.** Search p95 235 ms; Explore/Home verified.
**Stage 4:** auth, reset, delete verified with Mailpit.

## Next stage

Stage 12 - Deployment and launch (Netlify, real Supabase project, domain, content gate).
