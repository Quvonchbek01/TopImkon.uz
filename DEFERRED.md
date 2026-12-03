# DEFERRED.md — intentionally left for later

> Everything we decided to postpone, in one place, with the reason and the place
> to start again. Nothing here is a bug we forgot; each item was a conscious
> choice (Stages 1–11, last updated 2026-12-04). The short list of *open issues*
> stays in `PROGRESS.md`; this file explains *why* and *how* to pick each one up.

## 1. Must be done before or at launch (Stage 12 / owner)

| # | Item | Why deferred | Start again at |
|---|---|---|---|
| 1.1 | **Deploy to Netlify Free** (production host decided in Stage 1) | Needs the owner's Netlify account and API token | Stage 12: `netlify.toml`, `npm run build`, env vars from `.env.example` |
| 1.2 | **Real Supabase project** (production DB) | Needs the owner's Supabase account; only the local Docker stack exists | Stage 12: `supabase link`, `supabase db push`, copy URL + keys to Netlify |
| 1.3 | **Domain `topimkon.uz`** and DNS | Owner purchase; nothing to code | Stage 12: set `NEXT_PUBLIC_SITE_URL=https://topimkon.uz` |
| 1.4 | **Content launch gate**: 150 published real listings, 10 of 14 types, 70% verified in 30 days, demo data deleted | Content work, not code; only 40 demo listings exist | Stage 12 checklist; CSV import at `/admin/import` is the fast path |
| 1.5 | **Sentry account + DSN** (`NEXT_PUBLIC_SENTRY_DSN`) | Free tier, but needs a signup; the app runs fine without it | Netlify env vars; verify one test error appears in Sentry |
| 1.6 | **Google OAuth** in Supabase | Needs Google Cloud + Supabase dashboard credentials | README "Authentication"; test sign-in once with a real Google account |
| 1.7 | **Brevo SMTP** for real email (confirm, reset) | Needs a Brevo account; local email uses Supabase Mailpit | Supabase → Auth → SMTP settings; send one reset email in production |
| 1.8 | **Dependabot + secret scanning** on GitHub | Free, but must be enabled in repository settings (owner) | GitHub → Settings → Code security |
| 1.9 | **Uptime ping** for `/api/health` | Needs a free monitor account | Any free uptime service, ping every 5 minutes |
| 1.10 | Remove `/dev/design` completely | It is already staff-only in production; deleting is cleanup after launch is stable | Delete `src/app/[locale]/dev/` and its messages |

## 2. Performance (Stage 11 measured, unfinished)

| # | Item | Why deferred | Start again at |
|---|---|---|---|
| 2.1 | **Mobile Lighthouse performance 90+** (we reached 84 home / 71 explore / 72 detail, CLS 0) | The remaining cost is framework hydration (`react-dom` chunk ≈ 240 KB raw); the local laptop gives ±10–15 points between runs | Measure on the deployed Netlify URL first; only optimize against real numbers |
| 2.2 | **Trim client messages**: `NextIntlClientProvider` receives every namespace although only some are used by client components | Needs a namespace whitelist per route; getting it wrong shows raw keys in the UI | Build a per-route message subset; cover with the existing `messages.test.ts` |
| 2.3 | **Stricter CSP with nonces** (no `unsafe-inline` for scripts) | A nonce makes every page dynamic and disables static caching — conflicts with 2.1 | Only after caching is settled; use `proxy.ts` nonce + `x-nonce` header |
| 2.4 | **Remove legacy polyfills** (≈ 12 KiB unused) | Next 16 webpack always ships the polyfill chunk; not configurable yet | Check Next.js release notes; drop when `browserslist` targets are honoured |
| 2.5 | **Desktop Lighthouse profile** | Mobile-first product; desktop was not part of the acceptance list | Run `lighthouse --preset=desktop` once after deploy |

## 3. Testing gaps

| # | Item | Why deferred | Start again at |
|---|---|---|---|
| 3.1 | **Playwright coverage beyond the 2 MVP flows** (signup, save, tracker) | Stage 11 only required the two MVP flows; trackers are Plus | `e2e/` — copy the login helper pattern |
| 3.2 | **200% zoom / real keyboard walkthrough** recorded as a test | Manual check was done; scripting it needs an axe-core + zoom harness | Add `@axe-core/playwright` and a `zoom.spec.ts` |
| 3.3 | **Local DB clutter from e2e** (`e2e-<timestamp>-listing-*` drafts) | Harmless local drafts; the test needs unique slugs to be repeatable | `npm run db:reset` before a demo, or a cleanup script in `scripts/` |
| 3.4 | **Load test of the search RPC** beyond `bench:search` (p95 235 ms on 40 rows) | Target 20k rows; seed is 40 rows | Run `npm run bench:search` against a bigger fixture set |

## 4. Import and admin scalability

| # | Item | Why deferred | Start again at |
|---|---|---|---|
| 4.1 | CSV import inserts 100 rows per request and looks up each unique organization name separately | Fine for the 150-listing launch target | Bulk insert via one RPC or a queue when imports exceed ~1 000 rows |
| 4.2 | `database.types.ts` is edited by hand after a migration | The local Supabase CLI writes a different generator format than the committed file | Regenerate once with the pinned CLI version in `package.json` |
| 4.3 | Admin role management screen | MVP keeps `admin_roles` service-role only (SQL / Studio) to avoid privilege escalation | Stage 13+ if the team grows |
| 4.4 | Report-hold review has no dedicated "restore" button in a list | Staff can restore by changing the listing status | Stage 13 reports queue polish |

## 5. Telegram and notifications

| # | Item | Why deferred | Start again at |
|---|---|---|---|
| 5.1 | Automatic Telegram posting (bot + channel) | [LATER] per PROJECT_SPEC section 1; MVP copies the text by hand | Needs a bot token and a channel the owner controls |
| 5.2 | Email / in-app notifications, deadline reminders | [PLUS] Stages 14–15 | After MVP launch and real users |

## 6. Plus and Later (whole stages, not small items)

| # | Item | Why deferred | Start again at |
|---|---|---|---|
| 6.1 | Application tracker (Kanban) | [PLUS] Stage 13 | After the MVP launch gate |
| 6.2 | Notification engine (7/3/1-day reminders) | [PLUS] Stage 14 | Depends on 5.2 and cron |
| 6.3 | Saved searches and alerts | [PLUS] Stage 15 | Depends on 6.2 |
| 6.4 | "For You" personalization and match score | [PLUS] Stage 16 | Depends on profile data from real users |
| 6.5 | Abuse protection (Turnstile, Upstash rate limits) and analytics (PostHog) | [PLUS] Stage 17 | Free tiers exist; add when traffic justifies it |
| 6.6 | TopImkon Assistant (voice + text, web research) | [LATER] section 19; needs a paid AI decision and a cost cap | Only after Plus is done and the owner signs the cost decision |

## 7. How to use this file

- When you finish an item, delete its row here and mention it in the stage report.
- When you defer something new, add it with the same columns: *what*, *why*, *where to start*.
- `PROGRESS.md` keeps only the short "Known issues" list and links here.
