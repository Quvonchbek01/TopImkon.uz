# STAGE_PROMPTS.md: copy-paste prompts for TopImkon.uz (v2)

## How to use

1. Put `AGENTS.md`, `PROGRESS.md`, `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `DESIGN.md` and this file in the project root (or upload them to the AI chat).
2. Send the **Kickoff prompt** once.
3. Send **Stage 1**. When the AI finishes, test it, commit, then send **next** (or the next stage prompt). Each stage prompt is short because the details live in the documents.
4. If something breaks, use the **Fix prompt**. After every 2-3 stages, use the **Review prompt**.
5. New chat (context lost)? Use the **Resume prompt**.

**Roadmap**
- **MVP (Stages 1-12):** launch v1.0. Do not build anything from Plus before the launch gate is passed.
- **Plus (Stages 13-17):** after launch, in order.
- **Later:** ideas only (end of this file).

Tip: use the strongest model you have for Stages 2, 5, 7 and 10 (database, search, eligibility, CSV import). Easier stages can use a lighter model.

---

## Kickoff prompt (send once)

```
You are the lead engineer for TopImkon.uz. Read these files completely, in this order: AGENTS.md, PROGRESS.md, PROJECT_SPEC.md, ARCHITECTURE.md, DESIGN.md, STAGE_PROMPTS.md.

Then reply (in simple Uzbek, max 15 lines):
1. In your own words: what we are building and for whom (3 lines).
2. The 12 MVP stages in one line each, and what waits for Plus.
3. Any contradictions or gaps you found in the documents, with your proposed decision for each.
4. Confirm you will follow AGENTS.md: one stage per reply, review the previous stage first, stage report at the end, update PROGRESS.md, no Plus features during MVP.

Do not write any code yet. Wait for my message "Stage 1".
```

## Resume prompt (new chat)

```
New session for TopImkon.uz. Read AGENTS.md first, then PROGRESS.md, then the other documents it points to. Reply in simple Uzbek (max 8 lines): where we are, what the last stage did, known open issues, and the next stage. Then wait for my message.
```

---

# MVP

## Stage 1: Foundation + hosting test

```
Stage 1: Foundation. Follow AGENTS.md.

Build:
- Next.js (latest stable, App Router) + TypeScript strict + Tailwind + shadcn/ui + lucide-react + TanStack Query, ESLint, Prettier, Vitest.
- Folder structure from ARCHITECTURE.md section 4 (MVP folders only).
- Design tokens from DESIGN.md (CSS variables + Tailwind mapping, light and dark, manual theme toggle). Manrope via next/font.
- next-intl with /uz (default), /ru, /en; message files; language switcher; CI check that all three files have the same keys.
- Base layout: mobile top bar + bottom tab bar (Home, Explore, Saved, Profile), desktop top navigation, footer.
- Placeholder pages (title only) for every [MVP] route in PROJECT_SPEC.md section 10.
- /dev/design page: color swatches, typography scale, buttons, badges, cards, skeletons, the Uzbek glyph test text, and a contrast table of the pairs in DESIGN.md 2.7 (computed in code). Protect or remove it before launch.
- HOSTING TEST (ARCHITECTURE.md section 3): deploy this app to Vercel Hobby and also build it for the intended production host (Cloudflare via OpenNext, or Netlify). Report the bundle size and any problem. If Cloudflare's 3 MB limit is close, recommend Netlify. Log the decision.
- .env.example, .gitignore, README.md with beginner-friendly setup, GitHub Actions ci.yml (typecheck, lint, test, build, i18n key check).
- Create PROGRESS.md updates as AGENTS.md section 5 says.

Acceptance:
- npm run dev shows the home page in 3 languages, light and dark.
- The Uzbek UI text (uz.json) is written in the NEW alphabet (ö ğ ş ç, apostrophe ’), and a CI check rejects the old forms (oʻ, gʻ, o', g') in uz.json.
- The glyph test text from DESIGN.md section 3 (ö ğ ş ç, uppercase and bold too, plus the old oʻ gʻ forms) renders correctly in the chosen font.
- The contrast table shows every listed pair at AA or better.
- Hosting decision is logged. typecheck, lint, test, build all pass.
```

## Stage 2: Database schema and security

```
Stage 2: Database schema and RLS. Follow AGENTS.md. Review Stage 1 first.

Build (ARCHITECTURE.md section 5; PROJECT_SPEC.md sections 4 and 5). MVP tables only:
- Migrations: extensions, tables (organizations, opportunities, opportunity_translations, profiles, saved_opportunities, reports, suggestions, admin_roles, audit_log), check constraints for taxonomy values, indexes.
- Triggers: set_uzbekistan_eligible, updated_at, saves_count, profile creation on signup, enforce_daily_limit (5 per user per 24 h on reports and suggestions).
- RLS policies on every table and the is_admin() helper.
- README section: "How to create the Supabase project and run migrations" in plain steps.
- SQL tests: a user cannot read or write another user's rows; guests see only published/archived listings; the daily limit trigger blocks the 6th report; uzbekistan_eligible is derived correctly for all three nationality rules.

Acceptance:
- Migrations run cleanly on an empty Supabase project.
- All SQL tests pass.
Do NOT create Plus tables.
```

## Stage 3: Seed data and helpers

```
Stage 3: Seed data, clients, types. Follow AGENTS.md. Review Stage 2 first.

Build:
- supabase/seed.sql with 40 clearly labeled DEMO listings (is_demo = true) covering all 14 types, many countries, fields, funding types, deadline types and edge cases (rolling, unknown, yearly_recurring, closed within 7 days, archived, uzbekistan_eligible false, only_listed and excluded_listed nationality rules).
- Supabase client helpers (server, browser, admin) and generated TypeScript types.
- Zod schemas for opportunities and profiles in src/lib/validation.
- /api/health that runs a trivial DB query.
- A simple server-rendered list on /explore showing published open demo listings (temporary, replaced in Stage 6).
- Set up pg_cron for archive_expired() (a migration) and test it.

Acceptance:
- Seed loads; the list shows only open published listings (closed/archived/draft are absent).
- /api/health returns ok with the DB status.
```

## Stage 4: Auth, profile, onboarding

```
Stage 4: Auth, profile, onboarding. Follow AGENTS.md. Review Stage 3 first.

Build (PROJECT_SPEC.md sections 5, 9; ARCHITECTURE.md section 8):
- Email + password sign up, login, password reset, Google OAuth, logout, protected routes with redirect back, session refresh in the tiny middleware.
- Explain in README how to set Brevo SMTP and Google OAuth in the Supabase dashboard.
- Onboarding wizard (3 steps, skippable, progress bar) saving to profiles.
- Profile page: edit all fields, language certificates (add/remove with score and optional expiry), interests, funding need, theme and language, completeness bar, data export (JSON), account deletion.

Acceptance:
- A new user can sign up, finish or skip onboarding, edit the profile, switch language and theme, export and delete the account.
- Guests are redirected from account pages to login and back.
- Tests cover profile validation and completeness calculation.
```

## Stage 5: Search backend and URL filters

```
Stage 5: Search backend. Follow AGENTS.md. Review Stage 4 first.

Build (PROJECT_SPEC.md sections 4.8 and 8; ARCHITECTURE.md section 6):
- Final search_opportunities RPC: full-text (Russian/English configs; simple + trigram for Uzbek), the 10 MVP filters, sorting (deadline soonest, newest, most saved), keyset pagination, facet counts, lifecycle rules (open by default, include closed on request, archived never).
- The coarse eligibility pre-filter for the "only what I am eligible for" toggle (ARCHITECTURE.md section 7).
- The SQL function normalize_uz (ARCHITECTURE.md section 6) applied to indexed Uzbek text and to every query, with SQL fixture tests (ishchi/işçi, mas’ul, Washington, Cambridge, ng, typing without special characters).
- src/lib/search: URL <-> filter parser/serializer with Zod and unit tests.
- SQL tests on fixtures. Measure search p95 on the seed data and report it.

Acceptance:
- Typo test: "scolarship" and "stipendya" still return relevant results.
- Alphabet test: "özbekiston", "oʻzbekiston", "o'zbekiston" and "ozbekiston" return the same results.
- Closed and archived listings never appear by default.
- p95 under 400 ms on seed data (report the measurement).
```

## Stage 6: Explore and Home UI

```
Stage 6: Explore and Home UI. Follow AGENTS.md. Review Stage 5 first.

Build (PROJECT_SPEC.md sections 8 and 10; DESIGN.md 6.2 to 6.5, 6.11):
- /explore: search box, filter sidebar (desktop) and bottom sheet (mobile), quick chips, active-filter chips, sort menu, infinite scroll, skeleton, empty and error states. URL is the single source of truth.
- OpportunityCard exactly as DESIGN.md 6.2 (eligibility badge arrives in Stage 7; no match badge, that is Plus).
- Home page: hero search, type shortcuts, closing-soon strip, featured, "How it works", trust numbers.
- Replace the temporary list from Stage 3.

Acceptance:
- Acceptance criteria 1, 2, 4 and 5 in PROJECT_SPEC.md section 16 pass.
- Works at 360px, keyboard usable, no console errors.
```

## Stage 7: Detail page and eligibility

```
Stage 7: Detail page and eligibility. Follow AGENTS.md. Review Stage 6 first.

Build (PROJECT_SPEC.md sections 4.8, 7, 10):
- src/lib/eligibility: pure checkEligibility(profile, opportunity) returning pass/fail/unknown per criterion and overall status, with GPA scale conversion and age rule. Heavy unit tests, including all unknown cases.
- Shared-fixture test proving the SQL coarse pre-filter never drops a pair that TypeScript marks eligible or likely.
- /opportunities/[slug]: key-facts bar, eligibility checklist with progress ring, deadline countdown, sanitized markdown description, how to apply, documents checklist, Apply button (rel noopener noreferrer nofollow), share, similar opportunities, sticky mobile action bar. Open / Closed / Archived states per PROJECT_SPEC.md 4.8 (closed and archived never look live; archived is noindex).
- Eligibility badge on OpportunityCard for logged-in users with a profile.
- SEO: server rendering, metadata, OpenGraph, JSON-LD, hreflang. Approximate view counter (once per session).

Acceptance:
- Acceptance criterion 3 passes.
- Guests see the page without the personalized checklist and a prompt to sign up.
- Lighthouse mobile SEO 95+ on a detail page (report it).
```

## Stage 8: Saved items, suggest, report

```
Stage 8: Saved, Suggest, Report. Follow AGENTS.md. Review Stage 7 first.

Build (PROJECT_SPEC.md sections 9 and 10):
- Save/unsave with optimistic UI on cards and detail; /saved page sortable by deadline; saved state shown correctly after reload.
- /suggest form (login required, Zod validation) and the Report form on the detail page (login required). Show a friendly message when the daily limit is hit.
- After 3 open reports on one listing, set it to reported_hold (database trigger or server action; choose the simpler one and log it).

Acceptance:
- All flows work at 360px and with the keyboard.
- RLS tests confirm users only see their own saved items; the 6th report in 24 h is rejected.
```

## Stage 9: Admin panel (core)

```
Stage 9: Admin panel core. Follow AGENTS.md. Review Stage 8 first.

Build (PROJECT_SPEC.md section 11; DESIGN.md 6.12):
- Role-protected /admin (admin, editor) enforced on the server for every route and action. README: how to create the first admin row.
- Dashboard: counts, closing soon, needing re-verification (older than 90 days), open reports, suggestions waiting.
- Listing CRUD with translation tabs, draft/publish, verify toggle (sets last_verified_at), feature toggle, duplicate warning, Preview button for drafts. Revalidate cached pages on publish.
- Reports queue (dismiss, hide, archive) and suggestions queue (convert to draft, reject).
- Audit log for every admin action.
- In the listing form, show a warning (not an automatic conversion) when Uzbek text contains old forms (oʻ, gʻ), so the editor can write the new alphabet by hand.

Acceptance:
- Acceptance criterion 7 passes: a non-admin cannot reach any admin page or action (tested).
- An editor can create, publish and archive a listing end to end.
```

## Stage 10: CSV import and Telegram post generator

```
Stage 10: CSV import and Telegram post generator. Follow AGENTS.md. Review Stage 9 first.

Build (PROJECT_SPEC.md sections 6 and 11):
- CSV import: downloadable template, row-by-row validation (Zod), error preview with row numbers, duplicate detection (organization + normalized title + deadline year), commit only valid rows. Imported rows start as drafts.
- Telegram post generator: select 1-5 listings, produce a ready text in Uzbek (optional ru/en) with emoji, title, organization, deadline, funding, and the TopImkon link; one-tap Copy. Pure function in src/lib/telegram with unit tests (long titles, missing deadline, rolling deadline).

Acceptance:
- Acceptance criterion 6 passes with a 100-row sample CSV that includes deliberate errors.
- The generated post is under Telegram's message length limit and reads naturally in Uzbek, written in the new alphabet (ö ğ ş ç, apostrophe ’) for all fixed template words.
```

## Stage 11: Hardening

```
Stage 11: SEO, performance, accessibility, security, tests. Follow AGENTS.md. Review Stage 10 first.

Do (ARCHITECTURE.md sections 11 to 15; PROJECT_SPEC.md section 15):
- sitemap.xml (open listings only) and robots.txt (multilingual), OpenGraph images, structured data check.
- Performance pass: Lighthouse mobile 90+ on Home, Explore, Detail; first-load JS under about 180 KB per route; fix layout shift.
- Accessibility pass: keyboard, focus, labels, AA contrast in light and dark, 200% zoom. Fix everything found.
- Security pass: security headers and CSP, Zod coverage, markdown sanitization, RLS tests for every table, secrets scan.
- Playwright e2e for the two MVP flows (guest filter search; admin CSV import). Add Sentry with an env switch.
- Remove or protect /dev/design. Verify no green is used anywhere.

Acceptance:
- Report the Lighthouse numbers, issues found and fixed, and anything intentionally left.
- All MVP acceptance criteria 1-8 in PROJECT_SPEC.md section 16 pass.
```

## Stage 12: Deployment and launch

```
Stage 12: Deployment and launch. Follow AGENTS.md. Review Stage 11 first.

Write and verify (ARCHITECTURE.md sections 3, 9, 17, 18):
- docs/DEPLOY.md: step-by-step, beginner-friendly, in simple Uzbek: Supabase project, migrations, pg_cron, first admin, Brevo SMTP, Google OAuth, Sentry, environment variables on the host, domain via Cloudflare DNS, UptimeRobot monitor.
- Deploy to the host chosen in Stage 1. Write docs/DEPLOY_CLOUDFLARE.md (or the Netlify equivalent) for the move before any monetization; note limits.
- Re-check every free-tier limit in ARCHITECTURE.md section 2 against the providers' current pricing pages and log changes in the Decisions log.
- Backups: document the monthly manual export; add an optional weekly pg_dump GitHub Action.
- Launch checklist with pass/open per item: RLS tests, Lighthouse, i18n check, auth email test, sitemap submitted to Google Search Console, demo data deleted, content gate (below).

Acceptance:
- A person who has never deployed can follow docs/DEPLOY.md and get a live site.
- The launch checklist is complete.
```

## MVP launch gate (the owner checks this, not the AI)

Do not announce publicly until all are true:
- [ ] At least **150 published real listings**, covering at least **10 of the 14 types** (PROJECT_SPEC.md section 6).
- [ ] At least **70% verified** within the last 30 days; every listing has an official source link.
- [ ] All demo data deleted.
- [ ] Launch checklist from Stage 12 complete; MVP acceptance criteria 1-9 pass.
- [ ] Telegram channel ready; the first week of posts prepared with the admin generator.
- [ ] Weekly content routine scheduled in your calendar (2 sessions, about 1 hour each).

---

# PLUS (after launch, in this order)

## Stage 13: Application tracker

```
Stage 13: Tracker. Follow AGENTS.md. Review the latest stage first. Prerequisite: MVP launched.

Build (PROJECT_SPEC.md sections 3 and 10; DESIGN.md 6.9):
- Migration for tracker_entries with RLS.
- /tracker: Kanban (Saved, Preparing, Applied, Interview, Result) with drag and drop plus a "Move to..." menu, list view, notes, reminder date. Lazy-load the board. "Add to tracker" button on detail.

Acceptance: works at 360px and with keyboard; RLS tests confirm users only see their own entries.
```

## Stage 14: Notification engine

```
Stage 14: Notification engine. Follow AGENTS.md. Review Stage 13 first.

Build (PROJECT_SPEC.md section 12; ARCHITECTURE.md sections 9 and 10):
- Migrations: notification_settings, notification_queue (unique idempotency_key).
- NotificationChannel interface and EmailChannel (Brevo API). Localized minimal HTML+text templates in the DESIGN.md palette.
- Producers with idempotency keys; sender with batching, retries (3), daily cap under 300, reminders before alerts.
- Secured /api/cron/* routes (CRON_SECRET) and GitHub Actions workflows: hourly send-notifications, daily others. Follow the minutes budget in ARCHITECTURE.md section 9 (never every 15 minutes on a private repo).
- In-app notification center, notification settings page, signed one-click unsubscribe.
- Unit tests: idempotency, cap logic, retries.

Acceptance: running a cron route twice never sends duplicates (dry-run mode and a test inbox).
```

## Stage 15: Saved searches and deadline reminders

```
Stage 15: Saved searches and reminders. Follow AGENTS.md. Review Stage 14 first.

Build:
- Migration for saved_searches with RLS. "Save this search" from Explore; /alerts to list, edit, delete; frequency (instant, daily, weekly).
- saved-search-alerts and deadline-reminders jobs (7, 3, 1 days, user-adjustable) feeding the queue.
- Add the [PLUS] Explore filters: duration range and "hide saved/dismissed" (the dismissed part arrives with Stage 16; hide saved now).

Acceptance: PROJECT_SPEC.md acceptance criterion 12 passes (one reminder per user per listing per interval).
```

## Stage 16: For You personalization

```
Stage 16: For You. Follow AGENTS.md. Review Stage 15 first.

Build (PROJECT_SPEC.md section 13):
- Migration for user_events and opportunity_popularity (with the daily popularity-refresh and weekly cleanup jobs).
- src/lib/scoring/config.ts with the exact weights; scoring and diversity in TypeScript, using checkEligibility after a coarse SQL candidate query. No SQL scoring.
- Event logging (view, click, save, apply_click, dismiss) and behavior affinity.
- /for-you: greeting, completeness bar, tabs, cards with match badge and up to 3 "Why this?" chips, "Not interested", cold-start feed. Add "For You" to the bottom bar. Add "Best match" sort in Explore for logged-in users.
- Unit tests for scoring on fixtures (field match, funding fit, deadline sweet spot, diversity).

Acceptance: acceptance criteria 10 and 11 pass.
```

## Stage 17: Abuse protection and analytics

```
Stage 17: Turnstile, Upstash, PostHog. Follow AGENTS.md. Review Stage 16 first.

Build (ARCHITECTURE.md sections 12 and 13):
- Cloudflare Turnstile on signup, suggest and report.
- Upstash sliding-window rate limits on login/signup, search, report, suggest, view counter, password reset.
- PostHog (privacy-friendly, env-switched) with the events listed in ARCHITECTURE.md section 13; no personal data in properties.
- Admin dashboard: notification queue health.

Acceptance: limits and Turnstile are covered by tests or a documented manual test; no personal data in analytics.
```

---

# Later (ideas, no prompts yet)

Telegram bot and auto-posting to the channel (using the NotificationChannel interface), scrapers/RSS ingestion with admin approval, organization accounts, mobile app, payments or sponsored listings (requires moving off Vercel Hobby first). Write a stage prompt for each only when you decide to build it, using the **Change request prompt** below.

## Stage L1: TopImkon Assistant (draft; do NOT run before the prerequisites)

Prerequisites (PROJECT_SPEC.md section 19.8): MVP launched, Plus Stages 13-17 done, and these decisions written in the Decisions log: AI provider, monthly cost cap, voice approach, web search provider, history retention. If any is missing, the AI must stop and ask the owner first.

Build in four separate parts. One part per response; test each before the next.

```
Stage L1a: Assistant, text chat with read-only tools. Follow AGENTS.md. Review the latest stage first.
Build (PROJECT_SPEC.md section 19; ARCHITECTURE.md section 19):
- Floating button on every page and a chat panel (uz/ru/en), lazy-loaded.
- /api/assistant: streaming, Zod, Upstash rate limits, per-user daily limit, global cost cap, ASSISTANT_ENABLED kill switch.
- Read-only tools: search listings (returns an Explore URL), get listing, explain eligibility (checkEligibility), what closes this week, read my saved items/profile (own data only).
- Listing and web text treated as data, never as instructions. Tests for this.
Acceptance: scenarios 1 and 4 of section 19.9 pass; a guest gets public read-only help; nothing outside the allow-list can run.
```

```
Stage L1b: Assistant actions with confirmation. Review L1a first.
Build: action tools (save/unsave, add to tracker and move, set reminder, create saved search, edit profile fields, switch language/theme, open page) reusing existing server actions. Confirm card before every data change. No account-level or admin tools.
Acceptance: scenarios 2 and 5 pass; every action tool has a unit test proving it asks for confirmation and runs under the user's own session (RLS tests).
```

```
Stage L1c: Assistant web research. Review L1b first.
Build: web search tool behind an interface, answers with sources, clear labels "from TopImkon" vs "from the internet", "Suggest this to TopImkon" creating a normal suggestion. Never create listings or invent deadlines.
Acceptance: scenario 3 passes; conflicts between web and a listing show the listing plus "check the official site".
```

```
Stage L1d: Assistant voice mode. Review L1c first.
Spike first: test Uzbek, Russian and English voice quality with the chosen approach and report honestly. Only if acceptable, build: tap-to-talk, real-time spoken answers, visible listening indicator, no audio stored, consent text, hands-free use, keyboard fallback. Voice and text must share the same tools and confirmations.
Acceptance: scenarios 1, 2 and 6 work by voice and by text; if Uzbek quality is poor, ship text + voice for ru/en only and log the decision.
```

---

## Fix prompt (when something breaks)

```
Something is broken. Follow AGENTS.md section 8.

What I did: <what you clicked or ran>
What I expected: <expected result>
What happened: <error text or screenshot description>

Explain the cause in one simple Uzbek sentence, give the smallest fix, and tell me how to confirm it works. Do not change unrelated code.
```

## Review prompt (every 2 to 3 stages)

```
Do a full review of the project so far against PROJECT_SPEC.md, ARCHITECTURE.md, DESIGN.md and AGENTS.md. Check: missing features, bugs, security (RLS, secrets, validation), accessibility, mobile layout at 360px, performance, i18n key gaps, green colors, dead code, free-tier limit risks, and that no Plus feature slipped into MVP. Fix what you can now and update PROGRESS.md. Then give me a short Uzbek report: fixed, still open (with priority), and the single best next action.
```

## Change request prompt

```
I want to change the product: <describe in one or two sentences>.
First tell me which sections of PROJECT_SPEC.md, ARCHITECTURE.md and DESIGN.md are affected, whether it belongs in MVP, Plus or Later, and update the documents, add a line to the Decisions log, and only then change the code. Keep the current stage protocol.
```
