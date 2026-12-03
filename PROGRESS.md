# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 180 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-04
**Current stage:** Stage 12 — deployment, **Part A done** (docs + config); the live deploy needs the owner's accounts
**Release target:** MVP v1.0 (Stages 1-12)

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
| 12 | Deployment and launch | Part A done | `netlify.toml`, `docs/DEPLOY.md` (beginner Uzbek), `docs/DEPLOY_NETLIFY.md`, `docs/BACKUPS.md` + opt-in backup Action, `docs/LAUNCH_CHECKLIST.md`, `scripts/delete-demo-data.sql`; free tiers re-checked (Netlify is now 300 credits/month). **Owner actions left:** Supabase project, deploy, domain, content gate |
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

> The long list of everything we deliberately postponed (with reasons and where to
> start again) lives in `DEFERRED.md`. These are the short, current ones.

- **Hosting deployment not executed** (needs the owner's accounts; Stage 12).
- Content gate: no real listings yet (150 needed before launch).
- Google OAuth and Brevo SMTP are coded but untested locally (no credentials).
- Sentry is wired but has no DSN/account yet; set `NEXT_PUBLIC_SENTRY_DSN` on the host.
- Mobile Lighthouse performance is below 90 (see the verification log and
  `DEFERRED.md` section 2).

## Deployment (Stage 12)

- Beginner guide (Uzbek): `docs/DEPLOY.md` — Supabase project, migrations,
  `pg_cron`, first admin, Brevo SMTP, Google OAuth, Sentry, Netlify env vars,
  Cloudflare domain, UptimeRobot, Search Console.
- Netlify limits and upgrade triggers: `docs/DEPLOY_NETLIFY.md`.
- Backups (monthly manual + opt-in weekly Action): `docs/BACKUPS.md`.
- Launch checklist with pass/open per item: `docs/LAUNCH_CHECKLIST.md`.
- Demo data removal before launch: `scripts/delete-demo-data.sql`.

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
Deploying to the internet: follow `docs/DEPLOY.md` (Uzbek, step by step).
Low-RAM Windows: `$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build`.
First admin: README, section "First admin". E2E editor: `node --env-file=.env.local scripts/e2e-admin.mjs`.

## Verification log (latest first)

**Stage 11, 2026-12-04.** `npm run check` passes (typecheck, lint, i18n, tests,
Prettier) and the webpack build passes. **Playwright: 4/4 green** on a production
build with the local stack (`guest-search.spec.ts`, `admin-import.spec.ts`).
**Lighthouse mobile** (Chromium 1255, simulated slow 4G, `lighthouse@12`):

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Home `/uz` | 84 (best run 89) | 100 | 100 | 100 | 3.0 s | 400 ms | 0 |
| Explore `/uz/explore` | 71 | 100 | 100 | 100 | 3.9 s | 670 ms | 0 |
| Detail `/uz/opportunities/…` | 72 | 100 | 100 | 100 | 3.3 s | 770 ms | 0 |

The performance numbers swing by 10–15 points between runs on this laptop while
Docker/Supabase run in the background, so they are reported as a range, not a
single truth. Target was 90+: **not reached on mobile simulation**; LCP 3.0–4.0 s
against a 2.5 s target. Accessibility, best practices and SEO are 100 with zero
console errors. Optimisations shipped this stage: server-rendered Home cards,
TanStack Query only on Explore, `prefetch={false}` on cards and bottom tabs, first
Explore page down to 12 cards, design tokens in the OG image. Left for later
(documented): a nonce-based CSP (needs dynamic rendering), deeper JS trimming and
a real-device measurement on the deployed host.

Fixed this stage: hero label contrast, Explore heading order (sr-only h2), CSP
blocking the local Supabase origin, an async server card that broke the
client-rendered Explore grid (caught by e2e), `opengraph-image` placed outside the
locale layout, and (from the Stage 10 review) per-row CSV length/range errors.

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
