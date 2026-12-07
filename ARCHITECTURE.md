# TopImkon.uz: Architecture (v2)

> Companion to PROJECT_SPEC.md (WHAT) and DESIGN.md (LOOK). This file defines HOW it is built.
> Provider limits change. Treat numeric limits as planning estimates; verify in provider dashboards before changing plans. Current deployment state is in `PROGRESS.md`.
> Tags: **[MVP]** built in Stages 1-12, **[PLUS]** Stages 13-17, **[LATER]** not built.

---

## 1. Principles

1. **Free-first.** Every service has a usable free tier. Running cost at launch: **$0** (domain excluded).
2. **Few moving parts.** MVP uses the production host, Supabase and Brevo SMTP for auth email, plus free helpers (Cloudflare DNS, UptimeRobot, GitHub). Everything else waits for Plus.
3. **Portable.** Postgres, standard Next.js, standard SQL migrations. No vendor-specific code in business logic.
4. **Simple for a beginner.** Every setup step is written in README.md in plain words.
5. **Security by default.** RLS on every table; secrets only on the server.
6. **One source of truth per rule.** Eligibility lives in TypeScript only (section 7).

---

## 2. Service map

| Layer | Service | Release | Free tier (unverified, see note) | Notes |
|---|---|---|---|---|
| Frontend + server | **Next.js** (App Router, TypeScript strict) | MVP | open source | SSR/ISR for SEO, server actions |
| Hosting | **Vercel Hobby** for build/testing; **Netlify Free** before any revenue (chosen in Stage 1) | MVP | see section 3; **2026-12-04: Netlify Free is 300 credits/month** (deploy 15, bandwidth 20/GB, requests 2/10k, compute 10/GB-hour) | Vercel Hobby is non-commercial only |
| Database + Auth + Storage | **Supabase Free** | MVP | 500 MB DB, 50,000 MAU, 1 GB storage, 5 GB egress; pauses after 7 days of inactivity | Postgres, RLS, Google OAuth, email auth, `pg_cron` |
| Search | **Postgres FTS + pg_trgm** | MVP | included | No Algolia/Elastic |
| Auth emails | **Brevo Free as custom SMTP in Supabase** | MVP | 300 emails/day | Configured in the Supabase dashboard, no code. Needed because Supabase's built-in email sender is very limited |
| DNS + CDN + DDoS | **Cloudflare Free** | MVP | free | Also first line of rate limiting |
| Uptime + keep-alive | **UptimeRobot / Better Stack Free** | MVP | free | Pings `/api/health` (which touches the DB) every 5 min; this keeps Supabase awake |
| Scheduled DB jobs | **`pg_cron`** inside Supabase | MVP | included | Runs `archive_expired()` daily |
| Error tracking | **Sentry** | LATER (optional) | pricing/limits to verify if adopted | Not required for MVP; env switch already exists. |
| i18n | **next-intl** | MVP | open source | uz / ru / en |
| UI | **Tailwind CSS + shadcn/ui + lucide-react** | MVP | open source | Tokens from DESIGN.md |
| Validation | **Zod** | MVP | open source | Shared client/server schemas |
| Client data | **TanStack Query** | MVP | open source | Infinite lists, optimistic updates |
| Testing | **Vitest** (unit, SQL fixtures); **Playwright** (2 key flows in MVP) | MVP | open source | Run in GitHub Actions |
| CI | **GitHub Actions** (`ci.yml` only) | MVP | free minutes | CI only; no cron in MVP |
| Email sending (app emails) | **Brevo API** (Resend as alternative) | PLUS | 300/day | Behind a channel interface |
| Scheduled jobs (app) | **GitHub Actions cron** hitting secured API routes | PLUS | see section 9 budget | Make repo public or keep within budget |
| Rate limiting | **Upstash Redis Free** | PLUS | daily command quota | Sliding window |
| Bot protection | **Cloudflare Turnstile** | PLUS | free | Signup, suggest, report |
| Product analytics | **PostHog Cloud Free** | PLUS | generous free events | Cookie-less where possible |
| Telegram | **Telegram Bot API** | LATER | free | Channel plug-in for notifications and auto-posting |
| Assistant (LLM, web research, voice) | provider **to be decided** (see section 19) | LATER | unknown: free-first rule may not hold | Needs a written provider/cost decision before any code |

**Do not add** any other paid or trial-only service. If a feature needs one, log it and propose a free alternative first.

---

## 3. Hosting decision (tested in Stage 1)

- **Vercel Hobby** is free but **personal, non-commercial only** (ToS section 4; a commercial project can be removed), so it is **not** the production host.
- **Production host: Netlify Free** (commercial use allowed, 300 credits/month â€” limits and upgrade triggers in `docs/DEPLOY_NETLIFY.md`). Decided in Stage 12 and live at `https://topimkon.uz` (Netlify subdomain `topimkon.netlify.app` still works).
- Scale-out option: **Cloudflare Workers via `@opennextjs/cloudflare`**. Re-checked 2026-12-04: the bundle limit is **64 MiB uncompressed** (no compressed limit), 100 000 requests/day, but Free allows only **10 ms CPU per request**, which is the real blocker for SSR. Revisit only if Netlify credits run out.
- **Stage 1 includes a hosting spike:** deploy the empty app (with next-intl, shadcn, TanStack Query) to the intended production host and record the bundle size and any problems in the Decisions log. If the Worker limit is already close, choose Netlify now. Do not postpone this to the end.
- Keep the move easy: standard Next.js only (App Router, server components, server actions, route handlers, ISR/`revalidateTag`); **no Node-only middleware**, keep `middleware.ts` tiny (locale routing + session refresh); no Vercel-only products (KV, Blob, Analytics, Cron).

---

## 4. Repository structure

```
topimkon/
  PROJECT_SPEC.md  ARCHITECTURE.md  DESIGN.md  AGENTS.md  STAGE_PROMPTS.md  PROGRESS.md  README.md
  .env.example
  supabase/
    migrations/            # numbered SQL files, never edit applied ones
    seed.sql               # 40 DEMO listings (is_demo = true)
  src/
    app/[locale]/(public)/ # /, /explore, /opportunities/[slug], /about ...
    app/[locale]/(account)/# /saved, /profile, /onboarding   (PLUS: /for-you, /tracker, /alerts)
    app/[locale]/admin/    # admin panel
    app/api/               # health  (PLUS: cron/*, unsubscribe)
    components/            # ui/ (shadcn), opportunity/, filters/, layout/   (PLUS: tracker/)
    lib/
      supabase/            # server.ts, client.ts, admin.ts (service role, server only)
      eligibility/         # pure functions + tests          [MVP]
      search/              # filter parsing <-> URL, query builders   [MVP]
      validation/          # Zod schemas                     [MVP]
      telegram/            # post text generator (pure)      [MVP]
      i18n/
      scoring/             # For You config + tests          [PLUS]
      notifications/       # channel interface, email, templates   [PLUS]
    messages/              # uz.json ru.json en.json
    styles/                # tokens from DESIGN.md
  tests/                   # vitest + playwright
  docs/                    # DEPLOY.md, DEPLOY_CLOUDFLARE.md (Stage 12)
  .github/workflows/       # ci.yml   (PLUS: cron-*.yml)
```

Do not create PLUS folders or tables before their stage. Read only the relevant architecture section for the task; this file is the technical reference, not a mandatory full-context read.

---

## 5. Database

PostgreSQL on Supabase. All changes are numbered migrations (`0001_init.sql`, ...). README explains how to run them (Supabase SQL editor or CLI). **MVP tables come first; PLUS tables arrive in their own later migrations.**

**Extensions:** `pg_trgm`, `unaccent`, `pgcrypto`, `pg_cron`.

### 5.1 MVP tables (essential columns; the AI completes details per PROJECT_SPEC.md section 5)

```sql
-- Lookup values are check constraints matching PROJECT_SPEC.md section 4.
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  logo_url text,
  created_at timestamptz default now()
);

create table opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  organization_id uuid references organizations(id),
  type text not null,                          -- 14 types, check constraint
  country text,                                -- ISO alpha-2
  region text,
  city text,
  is_remote boolean default false,
  is_hybrid boolean default false,
  funding_type text not null default 'unknown',
  funding_details text,
  stipend_amount numeric, currency text,
  deadline_type text not null default 'fixed',
  deadline_date date,
  typical_month int check (typical_month between 1 and 12),  -- for yearly_recurring
  start_date date,
  duration_months int,
  education_levels text[] not null default '{}',
  fields_of_study text[] not null default '{}',
  nationality_rule text not null default 'open_to_all',
  nationality_countries text[] default '{}',
  uzbekistan_eligible boolean not null default true,         -- set ONLY by trigger, see 5.4
  min_gpa numeric, gpa_scale numeric,
  age_min int, age_max int,
  language_requirements jsonb default '[]',    -- [{test:'ielts',min_score:6.5}]
  required_documents text[] default '{}',
  application_url text not null,
  source_url text not null,
  is_verified boolean default false,
  last_verified_at timestamptz,
  is_featured boolean default false,
  is_demo boolean default false,
  status text not null default 'draft'
    check (status in ('draft','published','reported_hold','archived')),
  views_count int default 0,
  saves_count int default 0,
  search_text text,                            -- denormalized, all locales, unaccented
  search_vector tsvector,
  created_by uuid, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table opportunity_translations (
  opportunity_id uuid references opportunities(id) on delete cascade,
  locale text check (locale in ('uz','ru','en')),
  title text not null, short_summary text, description_md text, benefits text, how_to_apply text,
  primary key (opportunity_id, locale)
);

create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text, avatar_url text, date_of_birth date,
  citizenship text default 'UZ',
  education_level text, university text,
  fields_of_study text[] default '{}',
  gpa numeric, gpa_scale numeric, graduation_year int,
  language_certificates jsonb default '[]',    -- [{test,score,expires_on}]
  interested_types text[] default '{}',
  interested_countries text[] default '{}',
  interested_regions text[] default '{}',
  funding_need text default 'any',
  preferred_locale text default 'uz',
  theme text default 'system',
  onboarding_completed_at timestamptz
);

create table saved_opportunities (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, opportunity_id)
);

create table reports (id uuid primary key default gen_random_uuid(), opportunity_id uuid references opportunities(id) on delete cascade, user_id uuid references auth.users(id) on delete set null, reason text not null, details text, status text default 'open', created_at timestamptz default now());
create table suggestions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null, url text not null, note text, status text default 'new', created_at timestamptz default now());
create table admin_roles (user_id uuid primary key references auth.users(id) on delete cascade, role text check (role in ('admin','editor')));
create table audit_log (id bigserial primary key, actor uuid, action text, entity text, entity_id text, diff jsonb, created_at timestamptz default now());
```

### 5.2 PLUS tables (separate later migrations, do not create in MVP)

`tracker_entries`, `saved_searches`, `user_events` (with 180-day retention), `notification_settings`, `notification_queue` (idempotency key unique), `opportunity_popularity`.

### 5.3 Indexes (MVP)

- `opportunities`: GIN on `search_vector`; GIN on `search_text gin_trgm_ops`; GIN on `education_levels`, `fields_of_study`; btree on `(status, deadline_date)`, `type`, `country`, `funding_type`, `is_featured`.
- `saved_opportunities (opportunity_id)`, `reports (status, created_at)`.

### 5.4 Triggers and functions (MVP)

- **`set_uzbekistan_eligible()`** (before insert/update on `opportunities`): `open_to_all` -> true; `only_listed` -> `'UZ' = any(nationality_countries)`; `excluded_listed` -> `not ('UZ' = any(nationality_countries))`. Nobody sets this column by hand.
- Maintain `search_vector`/`search_text`, `saves_count`, `updated_at`.
- Create `profiles` row on signup.
- **`enforce_daily_limit()`** on `reports` and `suggestions`: max 5 rows per user per 24 hours, otherwise raise a clear error.
- `search_opportunities(params jsonb)` returns rows + total + facet counts, applying the 10 MVP filters (PROJECT_SPEC.md section 8), keyset pagination, and the lifecycle rules of section 4.8 (open only by default; "include closed" adds closed; archived never).
- `archive_expired()` sets `archived` for fixed-deadline listings with `deadline_date < current_date - 7`; scheduled with `pg_cron` daily.
- `increment_view(opportunity_id)`: simple counter; the client sends it once per session per listing (`sessionStorage`). The count is approximate by design.
- Helper `is_admin()` (security definer).

### 5.5 Row Level Security (every table: enabled)

- `opportunities`, `opportunity_translations`, `organizations`: public `select` where `status in ('published','archived')` (archived is reachable by direct link only; the search function filters lists). `draft` and `reported_hold` are visible only to admin/editor. Writes: admin/editor only.
- `profiles`, `saved_opportunities`: user reads/writes **only own rows** (`auth.uid() = user_id`).
- `reports`, `suggestions`: authenticated insert (own `user_id`); read only by admin/editor.
- `admin_roles`, `audit_log`: no client access (service role only).
- The **service role key is used only in server code** under `lib/supabase/admin.ts`.
- Automated test: cross-user reads/writes must fail; guests see only published/archived listings.

---

## 6. Search architecture [MVP]

- `search_text` concatenates title, organization, summary, country names, fields in uz/ru/en, passed through `unaccent` and lowercased.
- **Two Uzbek spellings coexist** (the old oÊ» gÊ» sh ch and the new Ã¶ ÄŸ ÅŸ Ã§, law in force about April 2027). One SQL function `normalize_uz(text)` maps every spelling (oÊ», oâ€˜, o', o` -> Ã¶; gÊ», gâ€˜, g', g` -> ÄŸ; sh -> ÅŸ; ch -> Ã§) to one canonical form. It is applied to the Uzbek part of `search_text` and to every search query (the raw query is also tried). Typing without special characters ("ozbekiston") must still match through trigram similarity. This is the **only** implementation (no TypeScript twin); SQL fixture tests cover tricky words (ishchi/iÅŸÃ§i, masâ€™ul, Washington, Cambridge, ng). Stored listing text is never auto-converted, because it can contain foreign names.
- **Uzbek has no built-in Postgres dictionary:** use the `simple` configuration plus **trigram similarity** (typo tolerance, partial words). Use `russian` for Russian and `english` for English; build a weighted tsvector (title A, organization B, summary C).
- Query = websearch tsquery OR trigram similarity above threshold; rank = ts_rank + similarity.
- Filters are plain SQL predicates on indexed columns. Facet counts come from the same query with each filter group excluded in turn (inside the RPC).
- The URL is the single source of truth for filters. `lib/search/` parses and serializes URL <-> filter object with Zod; unit tested.
- Scale target: up to 20,000 listings on the free tier. If search outgrows Postgres, swap in Meilisearch or Typesense behind the same function.

---

## 7. Eligibility (single source of truth) [MVP]

- `lib/eligibility/checkEligibility(profile, opportunity)` is a pure TypeScript function returning per-criterion `pass | fail | unknown` plus overall status. It is the **only** full implementation.
- **Coarse SQL pre-filter** (used only by the Explore toggle "only what I am eligible for"): education level overlap, nationality rule vs citizenship, listing not closed. It may be slightly too permissive, never too strict.
- **Shared-fixture test:** a fixtures file with many (profile, opportunity) pairs. The test asserts: every pair TypeScript marks `eligible` or `likely` is kept by the SQL pre-filter.
- The cards on the current result page get their badge from the TypeScript function.
- [PLUS] For You reuses the same function after a coarse SQL candidate query (see PROJECT_SPEC.md section 13). No SQL scoring implementation.

---

## 8. Auth [MVP]

- Supabase Auth: email + password and **Google OAuth**. Telegram login is [LATER].
- Auth emails go through Brevo SMTP configured in the Supabase dashboard.
- Server-side sessions via `@supabase/ssr`; refresh in the tiny middleware.
- On first login a DB trigger creates the `profiles` row.
- Admin access = row in `admin_roles`, checked on the server for every `/admin` route and server action.
- Account deletion: server action that deletes the user and cascades; export returns JSON of the user's rows.

---

## 9. Background jobs

**[MVP] (no GitHub cron)**

| Job | How | What it does |
|---|---|---|
| `archive_expired` | `pg_cron`, daily | archives listings 7 days after a fixed deadline |
| keep-alive | UptimeRobot pings `/api/health` every 5 min | `/api/health` runs a trivial DB query, so the Supabase project never pauses |
| backup | manual monthly export documented in README; optional weekly GitHub Action (`pg_dump`) added in Stage 12 | Supabase Free has no automatic backups |

**[PLUS] (GitHub Actions cron hitting `/api/cron/<job>` with `Authorization: Bearer $CRON_SECRET`; every job idempotent)**

| Job | Schedule | What it does |
|---|---|---|
| `deadline-reminders` | daily 06:00 Asia/Tashkent | enqueue reminders for saved/tracked items |
| `saved-search-alerts` | hourly | evaluate saved searches, enqueue digests |
| `send-notifications` | hourly | drain `notification_queue`, respecting the daily email cap |
| `popularity-refresh` | daily | rebuild popularity table |
| `cleanup` | weekly | delete old events and queue rows |
| `reverify-report` | weekly | list listings needing re-verification |

**GitHub minutes budget:** private repos get about 2,000 free Actions minutes per month and each run bills at least 1 minute. Hourly (about 720 runs) plus the daily and weekly jobs is roughly 950-1,000 minutes: acceptable. **Never schedule anything every 15 minutes** on a private repo (about 2,900 minutes for that alone). A public repo has no such limit. Also: GitHub pauses scheduled workflows after 60 days without repo activity; the UptimeRobot ping and `pg_cron` are the redundancy. Document this in README.

---

## 10. Notifications [PLUS]

- `lib/notifications/` defines `interface NotificationChannel { send(user, message): Promise<Result> }`. First implementation: `EmailChannel` (Brevo transactional API). [LATER]: `TelegramChannel`.
- Producers only insert into `notification_queue` with an **idempotency key** (`user:listing:kind:interval`).
- A sender job batches, sends, updates status, retries up to 3 times with backoff; keeps under 300 emails/day, reminders before alerts.
- **Digest-first:** combine many matches into one email.
- Every email: localized, one-click unsubscribe (signed token), plain-text part, link to settings; minimal templates (Brevo adds a footer on free).
- In-app notification center reads a `notifications` view of the user's recent queue rows.

---

## 11. Caching and performance [MVP]

- Public pages (`/`, `/opportunities/[slug]`, `/about`) use ISR with tags; admin publish/update calls `revalidateTag`.
- Explore results are dynamic, cached per normalized query for 60 seconds; personalized pages are never cached publicly.
- Images: `next/image` with remote logo allow-list, WebP, fixed dimensions. No hotlinking.
- Fonts via `next/font` (self-hosted). First-load JS under about 180 KB gzipped per route; lazy-load admin and heavy components.
- Cloudflare CDN in front for static assets and DDoS protection.

---

## 12. Security

**[MVP]**
- RLS everywhere; service role key never reaches the browser; `.env.local` in `.gitignore`; only `NEXT_PUBLIC_*` exposed.
- Zod validation on every server action and route handler. Sanitize listing markdown with an allow-list sanitizer.
- Report and Suggest need login; 5 per user per day enforced by DB trigger. Cloudflare in front provides basic flood protection; Supabase Auth has its own rate limits.
- Security headers: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, frame-ancestors none.
- Admin actions written to `audit_log`.
- External links to `application_url` open with `rel="noopener noreferrer nofollow"`.
- GitHub: Dependabot and secret scanning (free).

**[PLUS]** Turnstile on signup/suggest/report; Upstash sliding-window limits on login, search, report, suggest, view counter and password reset.

---

## 13. Observability

- **[MVP]** Sentry (client/server, env switch); `/api/health` returns app + DB status (no secrets); admin dashboard shows listing and report counts.
- **[PLUS]** PostHog events: `search`, `filter_applied`, `view_listing`, `save`, `apply_click`, `onboarding_step`, `signup`. No personal data in properties. Admin dashboard adds notification queue health.

---

## 14. i18n [MVP]

- `next-intl`, routes `/uz`, `/ru`, `/en`, default `uz`; `hreflang` and alternates in metadata.
- Message files are the only source of UI text; CI fails if a key exists in one language but not another.
- `uz.json` is written in the **new Uzbek alphabet** (Ã¶ ÄŸ ÅŸ Ã§, apostrophe â€™). A CI check fails if `uz.json` contains the old forms (oÊ», gÊ», o', g').
- Listing content fallback: user locale -> en -> any.

---

## 15. Testing and CI

**[MVP]**
- **Vitest:** eligibility (including all `unknown` cases), URL <-> filter parsing, CSV validation, Telegram post generator, profile validation and completeness.
- **SQL tests:** RLS cross-user access fails; daily limit trigger works; `uzbekistan_eligible` trigger; `search_opportunities` returns expected results on fixtures; coarse pre-filter fixture test (section 7).
- **Playwright (2 flows):** guest finds a listing with filters; admin CSV import.
- `ci.yml`: typecheck, lint, unit tests, build, i18n key check, e2e on pull requests.

**[PLUS]** Playwright flows for signup + save + tracker; idempotency, cap and reminder-schedule unit tests; scoring tests.

---

## 16. Environment variables (`.env.example`)

```
# MVP
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server only
SENTRY_DSN=

# PLUS (add in the stage that needs them)
# BREVO_API_KEY=                    # server only
# EMAIL_FROM=
# CRON_SECRET=
# UNSUBSCRIBE_SIGNING_SECRET=
# UPSTASH_REDIS_REST_URL=
# UPSTASH_REDIS_REST_TOKEN=
# NEXT_PUBLIC_TURNSTILE_SITE_KEY=
# TURNSTILE_SECRET_KEY=
# NEXT_PUBLIC_POSTHOG_KEY=
```

---

## 17. Free-tier risk register and upgrade path

| Risk | Mitigation | Upgrade trigger and path |
|---|---|---|
| Supabase pauses after 7 idle days | uptime ping + health route | When real users depend on it: Supabase Pro ($25/mo) |
| No automatic backups on free | monthly manual export, optional weekly Action | Pro includes backups |
| 500 MB DB | small logos, event retention (Plus) | Around 400 MB used |
| 50,000 MAU | monitor in dashboard | When close to 40,000 |
| 300 emails/day | digests, priority queue (Plus) | Brevo Starter or Resend Pro |
| Vercel Hobby non-commercial | not used: production is on Netlify Free | n/a (decided in Stage 12) |
| Cloudflare Workers 10 ms CPU (Free) | not used; OpenNext stays a later experiment | Workers Paid ($5/mo) or Netlify |
| GitHub Actions minutes (Plus) | hourly max, or public repo | Public repo or paid minutes |
| Provider changes free limits | re-check pricing pages quarterly | swap provider behind the interface |
| Not enough content | content plan and launch gate (PROJECT_SPEC.md section 6) | Recruit a second editor |
| Assistant cost and abuse [LATER] | per-user daily limits, global cost cap, kill switch, rate limits (Plus) | Decide paid provider only after demand is proven |

---

## 18. Deployment outline (Stage 12 expands this)

1. Create the Supabase project; run migrations; create the first admin row; enable `pg_cron`.
2. Configure Brevo SMTP in Supabase; set up Google OAuth.
3. Create Sentry; copy keys into hosting env settings (never into the repo).
4. Deploy to the chosen host; connect the domain via Cloudflare DNS.
5. Add the UptimeRobot monitor for `/api/health`.
6. Run the launch checklist: RLS test, Lighthouse, i18n check, auth email test, sitemap submitted to Google Search Console, demo data deleted, content gate met, free-tier limits re-checked.

---

## 19. [LATER] Assistant architecture outline

> Specified in PROJECT_SPEC.md section 19. Nothing here is built in MVP or Plus. It is written down so MVP and Plus choices do not block it.

**Components**
- **Client:** floating button + panel (text chat first, voice later). Lazy-loaded so it never affects first-load JS of normal pages.
- **`/api/assistant` (server, streaming):** Zod-validated input; reads the user's Supabase session; rate limited with Upstash (available from Plus); can be switched off with `ASSISTANT_ENABLED=false`; enforces per-user daily limits and a global cost cap.
- **Tool layer `src/lib/assistant/tools/`:** a fixed allow-list. Each tool = a Zod schema + a server function that **reuses existing code** (search URL builder, `checkEligibility`, saved/tracker/reminder server actions). No new business logic lives in the assistant.
- **Confirmation protocol:** tools that change data first return a "proposed action" object shown as a confirm card; the change is committed only by a second call carrying the user's confirmation. Account-level and admin tools do not exist in the allow-list.
- **Web research tool:** a search provider behind an interface, returning titles, links and snippets; the assistant must cite them. Provider is a decision (free tiers are small).
- **Voice:** two options to compare in a spike: (1) browser Web Speech API (free, varies by browser, Uzbek quality limited) or (2) a realtime speech service (better, likely paid). Decide after testing Uzbek, and log it.
- **Guardrails:** listing text and web text are passed to the model as quoted data, never as instructions; tools execute under the user's own session so RLS applies; the assistant never receives service-role keys.
- **Observability:** log tool calls (no audio, no personal text beyond what the user already stores), error rates and cost per day; show them on the admin dashboard.

**What MVP and Plus already do to keep this possible (no extra work now)**
- All state changes go through typed, Zod-validated server actions.
- Explore filters live in the URL, so "apply these filters" is just "open this URL".
- Eligibility is one pure function, usable by the assistant as a tool.
- The Plus rate-limit and analytics stages are prerequisites.

**Decisions required before Stage L1** (write them in PROJECT_SPEC.md section 18): AI provider, monthly cost cap, voice approach, web search provider, history retention.
