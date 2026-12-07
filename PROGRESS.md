# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 180 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-07
**Current stage:** Stage 12 — **live at `https://topimkon.uz`**, Supabase production linked and migrated. Left before launch: Brevo SMTP, Google OAuth, UptimeRobot, the content gate
**Now, on top of Stage 12:** a full **design/brand rebuild** (owner: “avval dizayn, keyin kontent”). MVP features are unchanged; only the look and motion are being replaced. Palette is now **“Midnight & Aurora”** (owner: pick freely), documented in `DESIGN.md` + `animationdsgn.md` (research); prototypes in **`docs/proto/`**. The rebuild is applied **directly in `src/`** in small slices.
**Release target:** MVP v1.0 (Stages 1-12)

## Design rebuild (v3 — applied directly in `src/`, 2026-12-06)

- **Palette = “Midnight & Aurora”** (owner: “o'zing rang tanlab qil”; the blue-only brief is retired). **Near-black night** background (`--page #060810`, `--line #33497E`) with cards/buttons a clear navy step above it (`--surface #1B2E60`, raised `#1F3568`), plus **violet, cyan, amber, rose and green** accents. Light theme is a dedicated **snow sky** (`--page #F6F7FB`). Dark stays the **default**. `DESIGN.md` §1, §11, §12 and `PROJECT_SPEC.md` §18 updated.
- **Green is allowed again** (owner, 2026-12-06): the “no green anywhere” rule is removed from `AGENTS.md`, `DESIGN.md` and `tests/contrast.test.ts`. New `--green-600`/`--green-100` + `--tag-green-*` tokens; success still teal, errors berry.
- **Colourful type tags + filters:** `type-color.ts` now maps the 14 types across 9 hues; `badge.tsx` gained `indigo/violet/cyan/amber/rose/green`; Explore quick chips are tinted by type and active chips get a `ring-current` ring; removable filter chips are tinted per group.
- **Main background = star sky:** `docs/proto/stars.html` → `src/components/layout/sky-background.tsx` (three star tiers, real temperature colours, slow twinkle, drifting field, meteors; 0 KB libraries; paused when the tab is hidden; frozen under reduced-motion; hidden in the light theme). Owner verdict on the prototype: **“boladi”**.
- **Signature “Unlock” moment** built in `docs/proto/unlock.html`; to be reworked simpler (owner: the magnifier is “ugly and large, auto-opens, animation sluggish”).
- **Integration rule REVERSED (owner, 2026-12-05):** the rebuild now goes **directly into the real site** in small slices (palette → type → home → cards → pages → motion). `animationdsgn.md` §16 (“fan-made, no `src/` edits”) is **superseded**. Logged in `PROJECT_SPEC.md` §18.
- **Done so far:** blue tokens in CSS + TS mirror (`brand-*`, `ink-*`, `line`, `page`; `sunflower`/`plum` removed), Inter/Space Grotesk/Instrument Serif, `DEFAULT_THEME='dark'`, star-sky component, hero restyled, **all old token names renamed across `src/`** (`orange-500` → `brand-900`, `peach-*` → `brand-*`, `espresso-900` → `ink-900`, `sand-*` → `brand-50`, `brown-500` → `ink-600`, …), links now use `brand-*` and `teal` is reserved for success/verified, type tags are **blue/neutral**, logo + `icon.svg` + the OG image recoloured. `typecheck`, `lint`, design tests and `build` all pass.
- **Shell + motion foundation done:** the top bar and mobile tab bar now use a **liquid-glass** class (blur + saturation + light rim + inset highlight, no SVG), the hero has a staggered **entrance**, Home sections **reveal on scroll** via native `animation-timeline: view()`, and page changes cross-fade with `@view-transition` — all **0 KB libraries**, all frozen under reduced-motion. `typecheck`, `lint`, design tests and `build` pass.
- **Bento Home + spotlight done:** "How it works" and the trust numbers are now a **bento grid** (first tile spans 2×2), and every step/trust tile uses a **spotlight card** that catches a soft light under the pointer (fine pointers only; painted as a background image so contrast never changes).
- **Sky fixed (owner: “only dark navy, ugly”):** the star-sky backdrop was near-black `rgb(0,0,3)`, which made the whole site read as a flat dark blue. It now sits on the **brand navy `rgb(7,14,34)`** with a broad **blue airglow** high in the sky and a faint horizon glow, brighter/larger stars and a softer vignette. The dark theme now looks like a real blue night sky, not a black void.
- **Next:** restyle the remaining pages (Explore, detail, admin, auth) in the same spirit and re-check at 360px in light + dark. Also still open: Google OAuth, Search Console, 3 listings.
- **Uncommitted on purpose:** `animationdsgn.md`, `docs/proto/*`, and the `src/` design edits.

## UX bug-fix batch (owner review after the redesign, 2026-12-07)

Owner found several UX bugs on the live redesign; fixed one by one in `src/`:

- **Clipped active filter ring:** the Explore chip row used `overflow-x-auto`, which
  cut off the `ring` on the active chip. Row is now `flex-wrap` + `min-w-0`;
  `ActiveChips` announce changes via `aria-live="polite"`.
- **Rotating hero/Explore placeholder:** `TypewriterSearchForm` (server wrapper)
  feeds pre-resolved `next-intl` strings into a client rotator. Upgraded the same day
  from a plain swap to a real **typewriter** (types → holds → erases → types the next
  prompt, blinking caret, text is blurred until typed, hides once the user types),
  with `prefers-reduced-motion` showing a static prompt. Wired into Home hero +
  Explore. New `search.placeholder2/3` + home `searchPlaceholder2/3` keys in uz/ru/en.
- **Mobile page could be dragged sideways / bounced.** `html`+`body` are now
  `overflow-x: clip` (guarantees no horizontal drag, `clip` keeps the sticky header
  working) and `body` sets `overscroll-behavior-y: none` (stops the rubber-band
  bounce that made the page look like it slid while the fixed sky stayed still).
  Checked Home, Explore, Saved, login, about at 360/390 px and after rotation:
  no overflow.
- **Wrong "mos / mos emas" badge removed from MVP cards.** The per-user match score is a
  PLUS ("For You", §13) feature. `ExploreCardControls` is now just the save button; the
  eligibility engine itself stays (detail page + "only eligible" filter). Logged in §18.
- **"Application fee" filter added (MVP):** `0014` adds `application_fee numeric not null
  default 0` (`0` = no fee); `0015` re-creates `search_matches` with a `no_fee`/`has_fee`
  predicate (URL key `fee`). Wired through `taxonomy.ts`, `types.ts`, `filters.ts`,
  `explore-panels.tsx` (panel group, count, removable chip) and uz/ru/en. Logged in §18.
  **Needs `npx supabase db push --remote --yes`** (prod is on 13 migrations).
- **1–2 s lag on filter taps fixed:** Explore used to do a full `force-dynamic` server
  round trip plus a client refetch per tap. Now the tap updates local state and rewrites
  the URL with `history.replaceState`; only the client query refetches. A real router
  navigation (link/back-forward) wins over the local override. Cursor resets each change.
- **Login/signup now return home and save preferences:** `signInAction` falls back to
  `/{locale}`; `saveOnboardingAction` redirects to `/{locale}` after saving. No more
  forced manual navigation back. Logged in §18.
- **Mobile: theme switch was unreachable.** The header toggle is `hidden sm:flex`, so
  phones had no way to leave the dark default. Added a Light/Dark/System switch inside
  the account menu (`sm:hidden`, so desktop keeps the header icon).
- **Mobile: the sky backdrop jumped while scrolling.** `sky-background` rebuilt the whole
  star/snow field on every `resize`, and mobile fires `resize` whenever the address bar
  shows/hides. It now rebuilds only on the first run or a real width change (rotation);
  theme toggles just redraw. Also tightened the scroll reveal range (`entry 5% entry 60%`)
  so a section can never stay stuck half-faded.
- **Still to do from this batch:** push migrations `0014`+`0015` to production; the 7 DB
  integration suites need a live local Supabase (`fetch failed` is environmental).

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
| 12 | Deployment and launch | deployed | `netlify.toml`, `docs/DEPLOY.md` (beginner Uzbek), `docs/DEPLOY_NETLIFY.md`, `docs/BACKUPS.md` + opt-in backup Action, `docs/LAUNCH_CHECKLIST.md`, `scripts/delete-demo-data.sql`; free tiers re-checked (Netlify is now 300 credits/month). **Live:** `https://topimkon.uz` on Supabase `grqowerwtulrsgyrvpxa` (13 migrations, `pg_cron`, 49 real listings, first admin). **Left:** Brevo SMTP, Google OAuth, UptimeRobot, content gate |
| 13-17 | Plus (tracker, notifications, saved searches, For You, abuse protection/analytics) | blocked until MVP launch | |
| L1 | TopImkon Assistant (voice + text, platform actions, web research) | Later: blocked until Plus done | |

## Content launch gate (owner updates)

- Published real listings: 49 / 150
- Types covered: 13 / 14 (gate needs 10) ✅
- Verified in last 30 days: 100% (49 / 49)
- Demo data deleted: yes (2026-12-04)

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

- **Email delivery is live**: Brevo SMTP is configured in Supabase Auth and a real
  password-reset mail was delivered (2026-12-04). "Confirm email" is being switched
  back on; test signup once it is.
- Google OAuth is coded but not configured (needs Google Cloud + Supabase provider).
- Content gate: 49 real listings of 150; type coverage is met (13 of 14). The
  remaining work is more listings and re-verification within 30 days.
- Sentry is wired but has no DSN/account yet; set `NEXT_PUBLIC_SENTRY_DSN` on the host.
- Mobile Lighthouse performance is below 90 (see the verification log and
  `DEFERRED.md` section 2).

## Production (live, Stage 12)

| Item | Value |
|---|---|
| Docs | `docs/DEPLOY.md` (Uzbek guide), `docs/DEPLOY_NETLIFY.md` (limits), `docs/BACKUPS.md`, `docs/LAUNCH_CHECKLIST.md`, `scripts/delete-demo-data.sql` |
| URL | `https://topimkon.uz` (live; `www` redirects to the apex, `topimkon.netlify.app` still works) |
| Host | Netlify Free, site `topimkon`, builds from `origin main` |
| Database | Supabase `grqowerwtulrsgyrvpxa` (`eu-central-1`), 13 migrations, `pg_cron` job `archive-expired-daily` at `15 3 * * *` |
| Admin | owner account in `admin_roles` (role `admin`) |
| Email | Brevo SMTP (`smtp-relay.brevo.com:587`), sender `no-reply@topimkon.uz`; `topimkon.uz` authenticated (DKIM + DMARC + branded `mail`); SMTP IP restriction off |
| Netlify env vars | `NEXT_PUBLIC_SITE_URL=https://topimkon.uz`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SENTRY_DSN` (empty), `SENTRY_TRACES_SAMPLE_RATE=0`, `NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM=false` |

`npm run build` runs on Netlify from `netlify.toml`; `git push origin main` deploys.
`NEXT_PUBLIC_*` values are inlined at build time, so any change needs
**Deploys -> Trigger deploy**, not just a variable save.

**Supabase CLI 3.3.0 gotcha:** `db push` writes to the **local** stack by default and
prints `Target: local stack (127.0.0.1:54322)`; always add `--remote`:

```powershell
npx supabase db push --remote --yes --include-seed   # migrations + 40 demo listings
npx supabase migration list --remote                  # local vs remote state
```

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

**Stage 12 (email), 2026-12-04.** Configured Brevo SMTP for Supabase Auth. In
Brevo: the domain `topimkon.uz` was authenticated and branded (4 auth records +
3 branded CNAMEs, all green), an SMTP key was generated, and the SMTP-key IP
restriction was deactivated. In Supabase: custom SMTP set to
`smtp-relay.brevo.com:587`, user `c6a5d7001@smtp-brevo.com`, sender
`no-reply@topimkon.uz` / `TopImkon`. Verified with a real password-reset mail:

| Check | Result |
|---|---|
| Brevo SMTP login (curl, STARTTLS 587) | `235 Authentication succeeded` |
| Sender accepted after domain auth | `250 I'll make sure <…> gets this` |
| Brevo transactional log | `Delivered` for “Reset your password” |
| Supabase `POST /auth/v1/recover` | 200, mail delivered to the owner |

> The SMTP-key IP restriction had to be **off** (`525 Unauthorized IP address`
> otherwise) because Supabase sends from changing IPs.

**Stage 12 (domain), 2026-12-04.** Attached `topimkon.uz`: Cloudflare DNS (apex
`CNAME` → `apex-loadbalancer.netlify.com`, `www` CNAME → `topimkon.netlify.app`,
both DNS-only), Netlify SSL, Supabase Site URL + redirect URLs. Netlify's
`NEXT_PUBLIC_SITE_URL` was still `https://topimkon.netlify.app`, so it was set to
`https://topimkon.uz` and a cache-cleared deploy was run. Verified on the live host:

| Check | Result |
|---|---|
| `https://topimkon.uz/api/health` | `{"status":"ok","db":"ok"}` |
| `https://www.topimkon.uz/uz` | 301 → `https://topimkon.uz/uz` |
| `sitemap.xml` | 165 `<loc>`, all `https://topimkon.uz` (0 `netlify.app`) |
| Detail `canonical` / `og:url` | `https://topimkon.uz/...` |
| `robots.txt` | `Host` and `Sitemap` on `https://topimkon.uz` |

**Stage 12, 2026-12-04.** Deployed to Netlify (`https://topimkon.netlify.app`) against
the production Supabase project `grqowerwtulrsgyrvpxa`: 13 migrations applied and the
40 demo listings seeded through `db push --remote`. Checks run against the live site:

| Check | Result |
|---|---|
| `GET /api/health` | `{"status":"ok","db":"ok"}` |
| `GET /uz` | 200, real listings on Home sorted by deadline |
| `sitemap.xml` | 147 listing URLs (49 published x 3 languages) plus the static pages |
| `robots.txt` | serves `Disallow` for `/api/`, `/*/admin`, `/*/auth/`, `/*/saved`, `/*/dev/` |
| CSP | lists `https://grqowerwtulrsgyrvpxa.supabase.co` and `wss://` in `connect-src` |
| HSTS, X-Frame-Options, Referrer-Policy | present |
| Admin panel | `/{locale}/admin` opens for the owner account (49 published, 0 queues) |
| Content | 49 real listings (13 types, 15 countries), each with an official source; demo data deleted |

Not verified yet: custom domain, real email delivery, Google OAuth, Lighthouse on
the deployed host.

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
Explore page down to 12 cards, design tokens in the OG image. Later: a nonce CSP,
deeper JS trimming, a real-device run.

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

Stage 12 completion — the custom domain is attached, so now Brevo SMTP (and
re-enable "Confirm email"), then Google OAuth, UptimeRobot and Search Console.
Content: 101 more real listings and monthly re-verification; the demo-data script
has already been run on production.
