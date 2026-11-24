# TopImkon.uz: Architecture (v1)

> Companion to PROJECT_SPEC.md (WHAT) and DESIGN.md (LOOK). This file defines HOW it is built.
> Provider limits and terms change frequently. Any numeric quota or commercial-use statement is a planning snapshot, not a guarantee; verify the official current terms immediately before deployment and record the checked date and decision in PROJECT_SPEC.md section 18.

---

## 1. Principles

1. **Free-first.** Target a $0 monthly infrastructure cost while usage remains within verified free quotas. This is a target, not a guarantee; never trade away security, privacy or reliability to preserve a free tier.
2. **Portable.** No vendor-specific code in business logic. Postgres, standard Next.js, standard SQL migrations. Any single service can be swapped.
3. **Simple for a beginner.** Fewest moving parts that still deliver the spec. Prefer managed services over self-hosting. Every setup step must be written in README.md in plain words.
4. **Security by default.** Row Level Security on every table; secrets only on the server.
5. **Respect free limits by design:** batch emails, cache pages, clean old data, never poll.

---

## 2. Service map

| Layer | Service / candidate | Cost and plan status | Why / notes |
|---|---|---|---|
| Frontend + server | **Next.js** (App Router, TypeScript strict) | open source | SSR/ISR for SEO, server actions |
| Hosting | Select after verifying current terms and target compatibility; Vercel, Cloudflare Workers (OpenNext) and Netlify are candidates | verify official plan limits before use | No plan is assumed to permit commercial use by default |
| Database + Auth + Storage | **Supabase** (start with Free if its current limits fit) | verify current DB, MAU, storage, egress, project and inactivity limits | Postgres, RLS, Google OAuth, email auth |
| Search | **Postgres FTS + pg_trgm** (inside Supabase) | included with database | No Algolia/Elastic needed |
| Transactional email | **Brevo** (initial candidate) | verify current daily/monthly quotas, footer and one-click unsubscribe support | Keep provider behind the same interface; choose an alternative only after checking current terms |
| Scheduled jobs | **GitHub Actions cron** hitting secured API routes; optionally `pg_cron` for pure-SQL jobs | verify current minutes and schedule policies | Must have a monitored fallback; scheduled jobs also perform DB keepalive |
| Rate limiting | **Upstash Redis** (initial candidate) | verify current free command quota and limits | Sliding-window limiter for auth/search/report/suggest |
| Bot protection | **Cloudflare Turnstile** | free | On signup, suggest, report forms |
| DNS + CDN + DDoS | **Cloudflare Free** | free | Put the domain behind it |
| Error tracking | **Sentry** (optional initial candidate) | verify current plan and data retention | Server + client errors |
| Product analytics | **PostHog Cloud** (optional initial candidate) or self-hosted alternative later | verify current event quota, privacy and retention | Cookie-less mode where possible; analytics can be disabled |
| Uptime monitoring | **UptimeRobot / Better Stack** (initial candidates) | verify current free monitoring limits | Pings `/api/health`; this does not itself schedule background jobs |
| i18n | **next-intl** | open source | uz / ru / en |
| UI | **Tailwind CSS + shadcn/ui + lucide-react** | open source | Tokens from DESIGN.md |
| Validation | **Zod** | open source | Shared client/server schemas |
| Client data | **TanStack Query** | open source | Infinite lists, optimistic updates |
| Testing | **Vitest** (unit), **Playwright** (e2e, key flows) | open source | Run in GitHub Actions |
| AI inference / embeddings (Stage 12) | No provider selected yet; any future provider is accessed through server-only adapters | Must meet the project's approved cost/privacy requirements before production enablement | Provider selection is a separate owner decision; Stage 12 can build and test the provider-neutral contract without a live provider |
| Later | **Telegram Bot API** | verify current bot/platform terms | Channel plug-in for notifications |

**Do not add** any other paid or trial-only service without explicit owner approval. If a feature needs one, document the cost, terms, data handling and a free alternative first. A free tier is not assumed to be commercially permitted; verify provider terms before launch.

---

## 3. Hosting decision (important)

- Use **Vercel Hobby** only for personal development/testing unless the current Vercel terms explicitly permit the intended use. Do not assume that a free plan permits a public commercial project.
- Before ads, sponsorships, subscriptions or other monetization, verify the then-current commercial terms and technical limits of the chosen host. Cloudflare Workers via `@opennextjs/cloudflare` and Netlify are candidates, not pre-approved guarantees; confirm plan eligibility, runtime compatibility, build limits and commercial-use terms before choosing.
- To keep the move easy:
  - Use only standard Next.js features (App Router, server components, server actions, route handlers, ISR/`revalidateTag`).
  - Avoid Node-only APIs in middleware and validate middleware/runtime compatibility against the selected deployment adapter. Keep `middleware.ts` tiny: locale routing and session refresh only.
  - Do not use Vercel-only products (Vercel KV/Blob/Analytics/Cron). Use Supabase, Upstash and GitHub Actions instead.
  - Keep a deployment guide for the selected production host. Stage 11 must verify the actual deployed build; do not claim compatibility based only on a successful local build.

---

## 4. Repository structure

```
topimkon/
  PROJECT_SPEC.md  ARCHITECTURE.md  DESIGN.md  AGENTS.md  README.md
  .env.example
  supabase/
    migrations/            # numbered SQL files, never edit applied ones
    seed.sql               # 40 DEMO listings (is_demo = true)
  src/
    app/[locale]/(public)/ # /, /explore, /opportunities/[slug], /about ...
    app/[locale]/(account)/# /for-you, /saved, /tracker, /alerts, /profile, /onboarding
    app/[locale]/admin/    # admin panel
    app/api/               # health, cron/*, webhooks, unsubscribe
    components/            # ui/ (shadcn), opportunity/, filters/, tracker/, layout/
    lib/
      supabase/            # server.ts, client.ts, admin.ts (service role, server only)
      eligibility/         # pure functions + tests
      scoring/             # For You config + tests
      search/              # filter parsing <-> URL, query builders
      notifications/       # channel interface, email (Brevo), templates
      validation/          # Zod schemas
      i18n/
    messages/              # uz.json ru.json en.json
    styles/                # tokens from DESIGN.md
  tests/                   # vitest + playwright
  .github/workflows/       # ci.yml, cron-*.yml
```

---

## 5. Database

PostgreSQL on Supabase. All changes are numbered SQL migrations (`0001_init.sql`, ...). The AI must explain in README how to run them (Supabase SQL editor or CLI).

**Extensions:** `pg_trgm`, `unaccent`, `pgcrypto` (UUIDs). `pg_cron` is optional and must not be assumed available on every plan. Enable extensions through a migration only after checking Supabase support.

### 5.1 Core tables (reference schema; implement every constraint and relationship below, plus all fields required by PROJECT_SPEC.md section 5)

```sql
-- Lookup values stay as enums or check constraints matching PROJECT_SPEC.md section 4.
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  logo_url text,
  created_at timestamptz not null default now()
);

create table opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  organization_id uuid not null references organizations(id),
  type text not null check (type in ('internship','summer_school','scholarship_bachelor','scholarship_master','scholarship_phd','exchange','fellowship','research_program','grant','competition','conference','volunteering','job_entry','course')), 
  country text check (country is null or country ~ '^[A-Z]{2}$'), -- ISO alpha-2; null for online/global
  region text,
  city text,
  is_remote boolean not null default false,
  is_hybrid boolean not null default false,
  funding_type text not null default 'unknown' check (funding_type in ('fully_funded','partially_funded','stipend_paid','unfunded','unknown')),
  funding_details text,
  stipend_amount numeric, currency text,
  deadline_type text not null default 'unknown' check (deadline_type in ('fixed','rolling','yearly_recurring','unknown')),
  deadline_date date,
  deadline_month smallint,
  start_date date,
  duration_months int,
  education_levels text[] not null default '{}',
  fields_of_study text[] not null default '{}',
  nationality_rule text not null default 'unknown' check (nationality_rule in ('open_to_all','only_listed','excluded_listed','unknown')),
  nationality_countries text[] not null default '{}',
  min_gpa numeric, gpa_scale numeric check (gpa_scale in (4,5,100)),
  age_min int, age_max int,
  age_reference text not null default 'unknown',
  age_reference_date date,
  eligibility_knowledge jsonb not null default '{}'::jsonb, -- per-criterion known/unknown
  language_requirement_mode text not null default 'all',
  language_requirements jsonb not null default '[]',    -- [{test:'ielts',min_score:6.5}]
  required_documents text[] default '{}',
  application_url text not null,
  source_url text not null,
  is_verified boolean not null default false,
  last_verified_at timestamptz,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','archived','reported_hold')),
  views_count int not null default 0,
  saves_count int not null default 0,
  search_text text,                            -- denormalized, all locales, unaccented
  search_vector_uz tsvector,
  search_vector_ru tsvector,
  search_vector_en tsvector,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((deadline_type = 'fixed' and deadline_date is not null and deadline_month is null) or (deadline_type = 'rolling' and deadline_date is null and deadline_month is null) or (deadline_type = 'yearly_recurring' and deadline_date is null and (deadline_month between 1 and 12 or deadline_month is null)) or (deadline_type = 'unknown' and deadline_date is null and deadline_month is null)),
  check (not (is_remote and is_hybrid)),
  check (is_remote or country is not null),
  check (age_min is null or age_min >= 0),
  check (age_max is null or age_max >= 0),
  check (age_min is null or age_max is null or age_min <= age_max),
  check (age_reference in ('application_deadline','program_start','specified_date','unknown')),
  check ((age_reference = 'specified_date' and age_reference_date is not null) or (age_reference <> 'specified_date' and age_reference_date is null)),
  check (language_requirement_mode in ('all','any')),
  check (nationality_rule <> 'only_listed' or cardinality(nationality_countries) > 0),
  check (nationality_rule <> 'excluded_listed' or cardinality(nationality_countries) > 0),
  check (stipend_amount is null or stipend_amount >= 0),
  check (duration_months is null or duration_months > 0),
  check (views_count >= 0 and saves_count >= 0),
  check ((min_gpa is null and gpa_scale is null) or (min_gpa is not null and gpa_scale is not null)),
  check (min_gpa is null or (gpa_scale = 4 and min_gpa between 0 and 4) or (gpa_scale = 5 and min_gpa between 0 and 5) or (gpa_scale = 100 and min_gpa between 0 and 100)),
  check (deadline_month is null or deadline_month between 1 and 12),
  check (jsonb_typeof(language_requirements) = 'array'),
  check (jsonb_typeof(eligibility_knowledge) = 'object'),
  check (education_levels <@ array['high_school','bachelor','master','phd','graduate_early_career']::text[]),
  check (fields_of_study <@ array['computer_science_it','engineering','business_economics','finance','law','medicine_health','natural_sciences','math_statistics','social_sciences','humanities_languages','arts_design','education','agriculture_environment','architecture_urban','journalism_media','public_policy_ir','energy_climate','any_field']::text[]),
  check (not ('any_field' = any(fields_of_study)) or cardinality(fields_of_study) = 1),
  check (required_documents <@ array['cv','motivation_letter','recommendation_letters','transcript','passport','language_certificate','portfolio','research_proposal','other']::text[])
);

create table opportunity_translations (
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  locale text not null check (locale in ('uz','ru','en')),
  title text not null, short_summary text, description_md text, benefits text, how_to_apply text,
  primary key (opportunity_id, locale)
);

create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text, avatar_url text, date_of_birth date,
  citizenship text check (citizenship is null or citizenship ~ '^[A-Z]{2}$'),
  education_level text check (education_level is null or education_level in ('high_school','bachelor','master','phd','graduate_early_career')), university text,
  fields_of_study text[] not null default '{}',
  gpa numeric, gpa_scale numeric check (gpa_scale in (4,5,100)), graduation_year int,
  check ((gpa is null and gpa_scale is null) or (gpa is not null and gpa_scale is not null)),
  check (gpa is null or (gpa_scale = 4 and gpa between 0 and 4) or (gpa_scale = 5 and gpa between 0 and 5) or (gpa_scale = 100 and gpa between 0 and 100)),
  check (date_of_birth is null or date_of_birth <= current_date),
  language_certificates jsonb not null default '[]' check (jsonb_typeof(language_certificates) = 'array'),    -- [{test,score,expires_on}]
  interested_types text[] not null default '{}',
  interested_countries text[] not null default '{}',
  interested_regions text[] not null default '{}',
  funding_need text not null default 'any' check (funding_need in ('must_be_fully_funded','partial_ok','any')),
  preferred_locale text not null default 'uz' check (preferred_locale in ('uz','ru','en')),
  theme text not null default 'system' check (theme in ('light','dark','system')),
  onboarding_completed_at timestamptz
);

create table saved_opportunities (user_id uuid not null references auth.users(id) on delete cascade, opportunity_id uuid not null references opportunities(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_id, opportunity_id));
create table tracker_entries (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, opportunity_id uuid not null references opportunities(id) on delete cascade, status text not null default 'saved' check (status in ('saved','preparing','applied','interview','result')), notes text, reminder_date date, updated_at timestamptz not null default now(), unique (user_id, opportunity_id));
create table saved_searches (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, name text not null, filters jsonb not null, alert_frequency text not null default 'weekly' check (alert_frequency in ('instant','daily','weekly')), last_sent_at timestamptz);
create table dismissed_opportunities (user_id uuid not null references auth.users(id) on delete cascade, opportunity_id uuid not null references opportunities(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_id, opportunity_id));
create table user_events (id bigserial primary key, user_id uuid not null references auth.users(id) on delete cascade, opportunity_id uuid not null references opportunities(id) on delete cascade, event text not null check (event in ('view','click','save','unsave','dismiss','apply_click')), created_at timestamptz not null default now());
create table notification_settings (user_id uuid primary key references auth.users(id) on delete cascade, email_enabled boolean not null default true, deadline_days int[] not null default '{7,3,1}', enabled_email_kinds text[] not null default '{deadline_reminder,saved_search_alert}');
create table notification_queue (id bigserial primary key, user_id uuid not null references auth.users(id) on delete cascade, kind text not null, channel text not null default 'email' check (channel = 'email'), payload jsonb not null default '{}'::jsonb, idempotency_key text not null unique, status text not null default 'pending' check (status in ('pending','processing','sent','failed','cancelled')), attempts int not null default 0, locked_at timestamptz, last_error text, created_at timestamptz not null default now(), sent_at timestamptz);
create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, kind text not null, title text not null, body text not null, href text, read_at timestamptz, created_at timestamptz not null default now());
create table opportunity_popularity (opportunity_id uuid primary key references opportunities(id) on delete cascade, saves_30d int not null default 0 check (saves_30d >= 0), calculated_at timestamptz not null default now());
create table reports (id uuid primary key default gen_random_uuid(), opportunity_id uuid not null references opportunities(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, reason text not null check (reason in ('expired','wrong_info','scam')), details text, status text not null default 'open' check (status in ('open','reviewing','dismissed','hidden','archived')), created_at timestamptz not null default now());
create table suggestions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, url text not null, note text, status text not null default 'new' check (status in ('new','reviewing','converted','rejected')), created_at timestamptz not null default now());
create table admin_roles (user_id uuid primary key references auth.users(id) on delete cascade, role text not null check (role in ('admin','editor')));
create table audit_log (id bigserial primary key, actor uuid references auth.users(id) on delete set null, action text not null, entity text not null, entity_id text, diff jsonb, created_at timestamptz not null default now());
```

The SQL above is a reference schema, not a ready-to-run migration. In migrations, also validate every taxonomy array (`interested_types`, regions, certificates and other JSONB structures) with shared Zod schemas and database checks where practical. Require non-empty translated titles and validate every external URL as HTTP(S) before publishing.

### 5.2 Indexes

- `opportunities`: GIN on `search_vector_uz`, `search_vector_ru`, `search_vector_en`; GIN on `search_text gin_trgm_ops`; GIN on `education_levels`, `fields_of_study`; btree on `(status, deadline_type, deadline_date)`, `type`, `country`, `funding_type`, `is_featured`.
- `user_events (user_id, created_at desc)`, `saved_opportunities (opportunity_id)`, `dismissed_opportunities (user_id)`, `tracker_entries (user_id, status)`, `notification_queue (status, created_at)`, `notifications (user_id, created_at desc)`.

### 5.3 Row Level Security (every table: enabled)

- Enable RLS on every table in the same migration that creates it; define explicit policies (no reliance on default behavior).
- `opportunities`: public select only for `status = 'published'`; admin/editor writes. `opportunity_translations`: public select only when the parent opportunity is published. `organizations`: public select only when at least one published opportunity references the organization; do not leak organizations used only by drafts.
- `profiles`, `saved_opportunities`, `dismissed_opportunities`, `tracker_entries`, `saved_searches`, `notification_settings`, `notifications`: select/update/delete only where `auth.uid() = user_id`; insert policies must also enforce `auth.uid() = user_id`. For `notifications`, clients may mark their own row read but cannot insert or change its content/owner. Users may undo a dismissal by deleting only their own `dismissed_opportunities` row. `enabled_email_kinds` controls email categories; each saved search stores its own instant/daily/weekly frequency.
- `user_events`: authenticated users may insert only events with `user_id = auth.uid()`; clients cannot update/delete events. Server-side events must validate the session and allowed event type.
- `reports`, `suggestions`: authenticated insert only with `user_id = auth.uid()`; read/update only by admin/editor. Apply rate limits and validate URLs/reasons.
- `admin_roles`, `audit_log`, `notification_queue`, `opportunity_popularity`: no direct client table access. Use a server-only service role for trusted operations. The in-app UI reads the separate owner-scoped `notifications` table, never the internal queue. Expose aggregate popularity only through safe server-side queries/RPCs.
- `is_admin()` must be `SECURITY DEFINER`, use an empty/fixed safe `search_path` with schema-qualified object names, check `auth.uid()` against `admin_roles`, avoid recursive RLS, and have `EXECUTE` revoked from `PUBLIC`/`anon` and granted only to the roles that need it. If editor-only and admin-only actions differ, use a role-aware helper such as `has_admin_role(allowed_roles)`; do not treat every editor as a full admin. Never accept a user ID or role from the browser as proof of admin status.
- Add SQL tests for anonymous access, cross-user reads/writes, draft leakage, organization leakage, and editor/admin permission boundaries.

### 5.4 Database functions (SQL / RPC)

- `search_opportunities(params jsonb)` returns rows + `total` + facet counts, applying all filters from PROJECT_SPEC.md section 8; keyset pagination. Validate params with Zod before calling; never accept a user ID in params as identity. If `eligible_only` or saved/dismissed exclusions are requested, require authentication and derive the user from `auth.uid()`. Call user-specific variants with the authenticated user's Supabase session/JWT, not a service-role client. If implemented as `SECURITY DEFINER`, set a safe `search_path`, whitelist returned columns and enforce published/expired/held visibility rules inside the function.
- `get_for_you(tab text, page_limit int, cursor jsonb)` derives the user from `auth.uid()` inside the function; never accept a caller-supplied user ID as the identity. Exclude rows in `dismissed_opportunities`. Call it with the authenticated user's Supabase session/JWT, not a service-role client. If implemented as `SECURITY DEFINER`, verify `auth.uid()` and set a safe `search_path`.
- `increment_view(opportunity_id)` accepts only published opportunities, is rate-limited server-side, and cannot be used to read private data or alter other counters.
- `archive_expired()` updates only `published` rows with `deadline_type = 'fixed'` when `deadline_date <= ((now() at time zone 'Asia/Tashkent')::date - 7)`; this means seven full local calendar days have elapsed. Never auto-archive rolling, yearly-recurring or unknown deadlines.
- Triggers: maintain the three locale-specific search vectors and trigram `search_text` when opportunities, translations or organization names change; maintain `saves_count` atomically; set `updated_at`. Before publishing, enforce at least one non-empty translated title, a valid organization, required source/application URLs and deadline-field consistency. Validate taxonomy arrays and JSONB shapes in Zod and, where practical, with database constraints.

---

## 6. Search architecture

- Multilingual text: `search_text` concatenates title, organization, summary, country names and field labels across uz/ru/en, normalized with `unaccent` and lowercase for trigram matching.
- Keep separate weighted vectors: Uzbek uses PostgreSQL `simple`, Russian uses `russian`, English uses `english`. Within each locale vector, weight title A, organization B and summary C. Do not claim one tsvector can use three language dictionaries at once.
- For each search request, use the selected UI locale's parser/configuration against its matching vector and optionally evaluate the other language vectors as fallback; use trigram similarity against normalized `search_text` for typos/partial terms. Normalize the query with the same unaccent/lowercase strategy.
- Combine matching signals with documented weights and deterministic tie-breakers; do not treat an empty or stop-word-only tsquery as a fatal error. Return stable keyset pagination ordered by the selected sort plus unique `id`.
- Filters are plain SQL predicates on indexed columns. Facet counts come from the same query with each filter group excluded in turn (done inside the RPC).
- The URL is the single source of truth for shareable public filters. User-specific filters (eligible-only, saved/dismissed exclusions) may be represented in the URL, but results must be recomputed for the authenticated owner and never served from a shared cache. `lib/search/` parses and serializes URL <-> filter object with Zod, and is unit tested.
- Performance target: test against a synthetic 20,000-listing dataset and report p95 latency and query plans. Do not assume this workload fits every free database quota. If search outgrows Postgres, evaluate a replacement behind the same function and obtain owner approval before adding a service.

---

## 7. Eligibility and personalization

- **Eligibility** (`lib/eligibility/`): pure TypeScript function `checkEligibility(profile, opportunity)` returning per-criterion `pass | fail | unknown` plus overall status. A confirmed absence of a restriction is not the same as an unverified requirement. Mirror only the minimal eligibility gate in SQL inside `get_for_you`; shared fixtures must prove SQL and TypeScript parity. Keep the TypeScript function as the canonical documented rule set.
- **Scoring weights** live in `lib/scoring/config.ts` (and are passed to the RPC), so tuning needs no migration.
- **Behavior affinity** reads only the current user's `user_events` from the last 90 days; clamp the final contribution to 0–10 as defined in PROJECT_SPEC.md. Persistent dismissals live in `dismissed_opportunities`, not only in the expiring event log. A daily job precomputes public `opportunity_popularity` (saves in last 30 days) into a small table; do not expose other users' event rows.
- **Data hygiene:** retain `user_events` for 180 days (aggregate before deletion), keep sent/failed `notification_queue` rows for 60 days unless needed for audit/debugging, cap uploaded logos at 100 KB and serve WebP. Re-check current database/storage quotas before setting retention values.

---

## 8. Auth

- Supabase Auth: email + password, magic link optional, **Google OAuth**. Telegram login is a later task.
- Server-side session handling via `@supabase/ssr`; refresh in the tiny middleware.
- On first login create the `profiles` and `notification_settings` rows via a DB trigger. The trigger must be `SECURITY DEFINER` with a fixed safe `search_path` and must use only the new auth user's ID. Keep citizenship unset until the user confirms it; an onboarding suggestion is not verified data.
- Admin access = row in `admin_roles`, checked on the server for every `/admin` route and server action. Prevent deletion/demotion of the last active admin until another admin is confirmed.
- Account deletion: server action that deletes the user and cascades; export returns JSON of the user's rows. Test cascade behavior for every user-owned table, including conversations added in Stage 12.

---

## 9. Background jobs

All jobs are secured API routes (`/api/cron/<job>`) requiring `Authorization: Bearer $CRON_SECRET`, triggered by **GitHub Actions schedules**. Every job is idempotent.

| Job | Schedule | What it does |
|---|---|---|
| `keepalive` | every 2 days (plus UptimeRobot every 5 min on `/api/health`) | trivial DB query to reduce inactivity risk; this does not guarantee that a free project will never pause |
| `archive-expired` | daily | calls `archive_expired()` |
| `deadline-reminders` | daily 06:00 Asia/Tashkent | enqueue 7/3/1-day fixed-deadline reminders and user-defined tracker reminders; deduplicate saved+tracked items |
| `saved-search-alerts` | on opportunity publish for `instant`; hourly for catch-up and due daily/weekly digests | enqueue matching alerts without duplicates |
| `send-notifications` | every 15 min | drain `notification_queue`, respecting the configured daily email cap; prioritize deadline reminders over saved-search alerts |
| `popularity-refresh` | daily | rebuild popularity table |
| `cleanup` | weekly | delete old events and queue rows |
| `reverify-report` | weekly | list listings needing re-verification for the admin dashboard |

Note: GitHub may disable scheduled workflows after prolonged repository inactivity or under platform policy. An UptimeRobot ping to the application does **not** reactivate GitHub Actions schedules. Stage 11 must verify the current GitHub policy and document a real fallback scheduler or an operational manual re-enable procedure; do not describe uptime monitoring as cron redundancy.

---

## 10. Notifications

- `lib/notifications/` defines `interface NotificationChannel { send(user, message): Promise<Result> }`. Initial email implementation may use Brevo after current quota/terms are verified. Later: `TelegramChannel`.
- Producers only insert into `notification_queue` with an **idempotency key** that includes user, listing/search, notification kind and the scheduled occurrence (for example the deadline date plus reminder offset).
- A sender claims queue rows atomically (for example `FOR UPDATE SKIP LOCKED`) and uses `locked_at` as a recoverable lease so concurrent workers do not process the same row simultaneously and crashed workers can be recovered. Use bounded retries with backoff and a terminal failed state; distinguish provider acceptance from confirmed delivery. Exactly-once email delivery cannot be guaranteed if the provider accepts a message but the network response is lost; use provider idempotency where available and document this residual duplicate risk.
- **Digest-first** design: combine many matches into one email to respect the configured provider quota. Set an internal daily cap below the verified provider limit. If the cap is reached, the rest wait for the next day.
- Every email: localized (user's locale), provider-supported one-click unsubscribe headers where available, a signed unsubscribe action, plain-text part and a visible settings link. Apply current provider-required footer/branding terms if any. If the selected provider cannot support the required unsubscribe behavior, do not send bulk marketing/digest emails through it until a compliant alternative is selected.
- In-app notification center reads from the separate owner-scoped `notifications` table. Never expose the internal `notification_queue` or its payload through a view or client query.

---

## 11. Caching and performance

- Public pages (`/`, `/opportunities/[slug]`, `/about`) use ISR with tags; admin publish/update calls `revalidateTag`.
- Explore may cache only anonymous, non-personalized public results per normalized query for 60 seconds. Bypass shared/public cache whenever results depend on eligibility, saved/dismissed state, profile data or authentication. Personalized pages and assistant responses are never publicly cached.
- Images: `next/image` with remote logo allow-list, WebP, fixed dimensions to avoid layout shift. No external image hotlinking.
- Fonts via `next/font` (self-hosted). JS budget: keep each route's first-load JS under about 180 KB gzipped; lazy-load the Kanban board, charts and admin.
- Use Cloudflare CDN in front for static assets and DDoS protection.

---

## 12. Security

- RLS everywhere; service role key never reaches the browser; `.env.local` in `.gitignore`; only explicitly safe `NEXT_PUBLIC_*` variables are exposed. A `NEXT_PUBLIC_` prefix is not itself proof that a value is safe.
- Zod validation on every server action and route handler. Output encoding for markdown (sanitize listing descriptions with an allow-list sanitizer).
- Rate limits (Upstash): login/signup, search, report, suggest, view counter, password reset.
- Turnstile on signup, suggest and report forms.
- Security headers: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, frame-ancestors none.
- Admin actions written to `audit_log` by trusted server code; audit records are append-only to clients and readable only by authorized administrators through server-side checks.
- External links to `application_url` open with `rel="noopener noreferrer nofollow"`.
- GitHub: enable Dependabot and secret scanning (free).

---

## 13. Observability

- Sentry for client/server errors (source maps on).
- `/api/health` returns app + DB status (no secrets).
- PostHog events: `search`, `filter_applied`, `view_listing`, `save`, `apply_click`, `onboarding_step`, `signup`. No personal data in event properties.
- Admin dashboard shows listing counts, report counts, notification queue health.

---

## 14. i18n

- `next-intl` with locale-prefixed routes: `/uz`, `/ru`, `/en`; default `uz`; `hreflang` and alternate links in metadata.
- Message files are the only source of UI text; CI fails if a key exists in one language but is missing in another.
- Listing content fallback: user locale -> en -> any.

---

## 15. Testing and CI

- **Vitest:** eligibility rules (including unknown/edge cases), scoring, URL <-> filter parsing, CSV validation, notification idempotency and timezone/date boundaries.
- **Playwright:** guest finds a listing with filters; signup + onboarding; save + tracker; admin CSV import; email unsubscribe and in-app notification ownership.
- **SQL tests:** RLS cross-user access must fail; draft/organization leakage must fail; admin/editor boundaries must hold; `search_opportunities` returns expected results on fixtures; SQL eligibility gate matches TypeScript fixtures.
- GitHub Actions `ci.yml`: typecheck, lint, unit tests, build, i18n key check, e2e on PRs.

---

## 16. AI assistant architecture (Stage 12)

### 16.1 Design principles
- AI is an application service, not a source of truth or an authorization layer.
- Keep provider-specific SDKs behind a server-only adapter in `src/lib/ai/providers/`.
- Keep model routing, retrieval, prompt construction and tool execution separate.
- Reuse existing search, eligibility, scoring, save, tracker and notification services. Do not duplicate their business rules.
- All AI features must degrade gracefully when providers, embeddings or quotas are unavailable.

### 16.2 Request flow
1. The client sends a validated message and conversation identifier to a server route.
2. The server authenticates the user (or creates/validates a restricted guest session), applies rate and usage limits, and loads only authorized conversation context.
3. If an approved provider is configured, the orchestrator classifies the task and selects a configured model based on declared capability, latency and cost. If none is configured, production returns the localized unavailable state without invoking the development/test stub.
4. Retrieval uses existing Postgres full-text/search capabilities and, when configured, vector similarity. Combine lexical and semantic retrieval rather than depending on embeddings alone.
5. Retrieved records are restricted to published opportunities and other explicitly public knowledge. Personal profile retrieval is allowed only for the authenticated owner.
6. The model receives retrieved content as untrusted reference data and produces an answer or a proposed tool call.
7. Tool arguments are validated with Zod; server-side authorization and ownership checks run independently of the model.
8. Read-only tools may execute within the user's permissions. Any mutation (save, tracker change, reminder) returns a confirmation proposal first and executes only after a separate, explicit confirmation request.
9. Responses include source identifiers/URLs where relevant. Personalized responses are never publicly cached.

### 16.3 Provider abstraction and routing
**Provider selection is intentionally deferred.** Stage 12 must not select DeepSeek, OpenRouter, NVIDIA or any other vendor/model by assumption. The project owner will make that decision separately after reviewing current price, free-tier limits, privacy terms, supported capabilities and expected usage.
- Define a provider-neutral interface for text generation, streaming and (optional) tool calling without coupling business logic to a vendor SDK.
- Until a provider is explicitly approved, use only a clearly labelled development/test stub to test the interface and UI. The stub must never be exposed as real AI in production.
- If no approved provider is configured, disable AI generation gracefully and show a localized unavailable state; all non-AI TopImkon features must continue working. Do not block the rest of Stage 12 on vendor selection.
- Configure provider/model identifiers through server environment variables. Do not scatter provider-specific model names across business logic.
- Support a primary model and optional fallback model. Fallback is permitted only when the fallback supports the required capability; otherwise return a clear unavailable response.
- Treat embeddings as a separate capability with its own provider/model and configurable vector dimension.
- Never assume every model supports identical context sizes, streaming, structured output or tool calling. Declare capabilities and validate routing against them.
- Set request timeout, bounded retry with backoff, output token ceiling and per-request context ceiling.
- Do not silently switch to an unconfigured provider or paid service.

### 16.4 Retrieval and knowledge
- Supabase/Postgres remains the canonical store.
- Use existing `search_opportunities` for lexical retrieval and filters. Add vector retrieval only through a documented migration and index after checking current Supabase/Postgres extension support and free-tier cost.
- If vector search is enabled, store embedding model identifier and dimension/version with each embedding; reject mismatched dimensions and support re-embedding after model changes.
- Do not embed secrets, private conversations or sensitive profile fields.
- Reindex published listing content on publish/update and remove or invalidate vectors when a listing is unpublished or archived.
- Retrieve only fields required for the answer. Include stable opportunity IDs, locale, last-verified timestamp and canonical detail URL.
- If vector service is unavailable, fall back to lexical search. If no trustworthy evidence is found, say that the platform data does not establish the answer.

### 16.5 Tool execution boundary
Implement a registry of narrowly scoped tools. Initial tools:
- `search_opportunities`
- `get_opportunity_details`
- `find_similar_opportunities`
- `get_my_profile` (authenticated owner only; minimal allow-listed fields)
- `check_my_eligibility` (calls the existing deterministic engine)
- `compare_opportunities`
- `propose_save_opportunity` / `confirm_save_opportunity`
- `propose_tracker_update` / `confirm_tracker_update`
- `propose_reminder` / `confirm_reminder`

Do not expose arbitrary database query, admin CRUD, arbitrary URL fetch, shell or filesystem tools. Mutations must use existing domain services and require a short-lived, user-bound confirmation token or equivalent server-verified confirmation state. Re-check authorization and ownership at execution time.

### 16.6 Data model and security
- Add numbered SQL migrations only; never edit an applied migration.
- Conversation and message tables must have RLS enabled in the creation migration. Users can select, insert and delete only their own conversation data.
- Guest sessions must not be able to query authenticated conversation tables.
- Store minimal metadata for usage accounting (provider/model, latency, token counts when available, status); do not store API keys or full sensitive prompt payloads.
- Never send service-role credentials to the client. Never trust user_id, role, tool permission or confirmation status supplied by the model/client without server verification.
- Validate all request bodies and tool arguments with Zod. Accept only `http:`/`https:` URLs for source, application, organization and suggestion links; restrict notification `href` to safe internal paths. Apply per-IP guest limits and per-user authenticated limits.
- Sanitize Markdown and link protocols before rendering.
- Retrieved content and user documents are untrusted; defend against prompt injection by delimiting source material and explicitly instructing the model not to follow instructions found inside it. Security must still be enforced by code.

### 16.7 Cost, reliability and observability
- Free-first: re-check current provider limits before enabling production usage; document quotas and fallback behavior.
- Apply per-user/guest daily limits, maximum message size, maximum retrieved records and maximum output tokens.
- Track estimated usage without logging private content. Add provider latency/error and tool success/failure metrics.
- Cache only non-personal retrieval results with explicit invalidation. Never publicly cache user-specific answers.
- Handle provider quota exhaustion, timeout and malformed output with a clear localized message.
- Add tests for provider routing/fallback, retrieval citations, authorization, ownership, confirmation gates, prompt injection, deterministic eligibility and conversation RLS.

### 16.8 Suggested code organization
Use the existing repository conventions and adjust only if the actual tree differs:
- `src/lib/ai/providers/` — provider adapters and capability declarations
- `src/lib/ai/router.ts` — model selection and fallback
- `src/lib/ai/retrieval/` — lexical/vector retrieval and source normalization
- `src/lib/ai/tools/` — typed tool schemas and authorized handlers
- `src/lib/ai/prompts/` — versioned system/task prompts
- `src/lib/ai/orchestrator.ts` — request orchestration
- `src/app/api/ai/chat/route.ts` — validated chat endpoint
- `src/app/[locale]/(public)/assistant/` or the route group matching the actual app — assistant UI
- `supabase/migrations/` — conversation, message, usage and optional embedding schema

Do not create duplicate services if equivalent modules already exist.

## 17. Environment variables (`.env.example`)

```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server only
BREVO_API_KEY=                      # server only
EMAIL_FROM=
CRON_SECRET=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
# Set only if the selected host/provider requires an explicit runtime environment
APP_ENV=development
DEFAULT_TIME_ZONE=Asia/Tashkent
SENTRY_DSN=
NEXT_PUBLIC_POSTHOG_KEY=
UNSUBSCRIBE_SIGNING_SECRET=
# AI provider configuration (server only; configure only providers actually used)
AI_PRIMARY_PROVIDER=
AI_PRIMARY_MODEL=
AI_PRIMARY_API_KEY=
AI_FALLBACK_PROVIDER=
AI_FALLBACK_MODEL=
AI_FALLBACK_API_KEY=
AI_REQUEST_TIMEOUT_MS=30000
AI_MAX_OUTPUT_TOKENS=1200
AI_MAX_CONTEXT_TOKENS=
AI_GUEST_DAILY_LIMIT=
AI_USER_DAILY_LIMIT=
# Optional embeddings; keep dimension aligned with the database vector column/index
AI_EMBEDDING_PROVIDER=
AI_EMBEDDING_MODEL=
AI_EMBEDDING_API_KEY=
AI_EMBEDDING_DIMENSIONS=
```

---

## 18. Free-tier risk register and upgrade path

| Risk | Mitigation | Upgrade trigger and path |
|---|---|---|
| Supabase may pause inactive free projects (verify current inactivity policy) | authenticated DB keepalive job plus monitoring; confirm scheduled job actually runs | Upgrade only after verifying current plan terms and need |
| Database/storage/MAU quotas | cleanup job, small logos, event retention and dashboard monitoring | Upgrade only when approaching the currently verified plan limits |
| Email provider quotas/terms can change | digests, priority queue, quota monitoring and a hard daily cap | Re-check current provider pricing and terms before upgrade or switch |
| Hosting plan may restrict commercial use or runtime features | verify terms and deploy target before public/commercial launch | Choose a host only after current commercial terms and compatibility tests |
| AI provider free quota or policy changes | no provider is selected; configure limits and disable AI until owner approval | re-check provider terms/quotas before selection; disable AI or switch only after approval |
| Embedding model/dimension changes | version embeddings and keep lexical fallback | re-embed in batches and rebuild vector index after migration |
| Hosting bundle/runtime limits | lean dependencies, lazy loading and real deployment tests | Re-check the selected plan's current limits before upgrading or switching |
| Provider changes free limits | re-check official terms before enablement and periodically thereafter | swap provider behind the interface only after owner approval |

---

## 19. Deployment outline (Stage 11 expands this)

1. Create Supabase project; run migrations; create the first admin row through the documented secure bootstrap procedure (never expose a public admin-signup route).
2. Create Brevo, Upstash, Turnstile, Sentry, PostHog accounts; copy keys into hosting env settings (never into the repo).
3. Deploy to the chosen host; connect domain via Cloudflare DNS.
4. Add GitHub Actions secret `CRON_SECRET` and a repository variable for the public site URL; enable the cron workflows.
5. Add an uptime monitor for `/api/health`; remember this checks availability, not whether scheduled jobs are running. Verify the scheduler separately.
6. Run the final launch checklist: RLS test, Lighthouse, i18n check, email test, sitemap submitted to Google Search Console.
