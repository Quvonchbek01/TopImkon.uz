# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 180 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-03
**Current stage:** Stage 9 done (next: Stage 10 — CSV import and Telegram post generator)
**Release target:** MVP v1.0 (Stages 1-12)

## Stage status

| Stage | Name | Status | Notes |
|---|---|---|---|
| 1 | Foundation + hosting test | done | shell, tokens, i18n in the new Uzbek alphabet, MVP routes, design/contrast page, CI; hosting decision logged |
| 2 | Database schema and security | done | migrations 0001-0005: MVP tables, constraints, triggers, RLS, staff helpers; DB tests pass |
| 3 | Seed data and helpers | done | 40 demo listings + translations, Supabase clients, Zod schemas, `/api/health`, pg_cron archive job |
| 4 | Auth, profile, onboarding | done | email/password, Google button, reset, session proxy, 3-step onboarding, profile, export, delete |
| 5 | Search backend and URL filters | done | 0007: `normalize_uz`, search-vector triggers, 10 filters, facets, keyset cursor, lifecycle, coarse eligibility pre-filter; p95 235 ms |
| 6 | Explore and Home UI | done | quick chips, filter sheet/sidebar, sort, infinite scroll, OpportunityCard, Home sections; browser-verified |
| 7 | Detail page and eligibility | done | 0008 + 0009; `checkEligibility` + shared fixture; detail page, checklist, countdown, markdown, JSON-LD/hreflang; Lighthouse SEO 100 |
| 8 | Saved, suggest, report | done | save/unsave + `/saved` (sortable); `/suggest`; report dialog + daily limit; 0010 `reported_hold`; 0011 search `ids`; RLS + limit tests |
| 9 | Admin panel (core) | done | 0012 `staff_role()`; guarded `/{locale}/admin` (layout + every action); dashboard; listing CRUD with translation tabs, alphabet warning, preview; reports + suggestions queues; audit log; browser-verified |
| 10 | CSV import and Telegram post generator | next | |
| 11 | Hardening | todo | |
| 12 | Deployment and launch | todo | |
| 13-17 | Plus (tracker, notifications, saved searches, For You, abuse protection/analytics) | blocked until MVP launch | |
| L1 | TopImkon Assistant (voice + text, platform actions, web research) | Later: blocked until Plus done | |

## Content launch gate (owner updates)

- Published real listings: 0 / 150
- Types covered: 0 / 10
- Verified in last 30 days: 0%
- Demo data deleted: no

## Key decisions since Stage 6 (full log: PROJECT_SPEC.md section 18)

- Selling points from Stage 7-8: see the log — eligibility is TypeScript only,
  the view counter is an RPC, Markdown is a small safe parser, three open reports
  set `reported_hold` by trigger, `/saved` reuses the search RPC with `ids`.
- Stage 9: `staff_role()` returns the caller's own role (admin/editor/null) and is
  the single check used by `requireStaff()` on every admin page and action.
- Stage 9: `admin_roles` stays service-role only; the first admin is created in
  the SQL editor / Studio (README). The app never grants roles in the MVP.
- Stage 9: the listing form's actions are one server action
  (`saveListingAction`), bound by `adminSubmitAction` so the form keeps its text
  and shows a short error code instead of navigating away.
- Stage 9: the old-alphabet check warns only (`sh`/`ch` only in Uzbek text and
  with an exemption list); nothing is converted automatically.
- Stage 9: report outcomes are dismiss / hide (draft) / archive; a held listing
  returns to public only through a staff status change (`restoreListingAction`).

## Known issues / open items

- **Hosting deployment not executed** (needs the owner's accounts; Stage 12).
- `/dev/design` must be removed or protected before launch (Stage 11).
- CSV import and Telegram generator: Stage 10.
- Google OAuth and Brevo SMTP are coded but untested locally (no credentials);
  local email uses Supabase Mailpit.
- The local Supabase CLI is newer than the committed `database.types.ts`
  generator format; edit that file by hand when a migration changes types.
- A guest opening `/admin` gets the login page; a signed-in non-staff user gets
  `/profile?forbidden=1` with a short note.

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

**Stage 9, 2026-12-03.** Migration 0012 applied locally. `npm run check` passes with
**212 tests** (22 files), including a new DB suite proving: `staff_role()` returns
editor/admin/null; ordinary users cannot read drafts or update listings while an
editor can; an editor creates, translates, publishes and archives a listing end to
end; the reports queue is staff-only; `admin_roles` stays service-role only; the
audit log is invisible to staff sessions. Browser check (production build): a
signed-in ordinary user is redirected from every `/admin/*` page to
`/profile?forbidden=1` with the "no permission" note; an editor sees the dashboard
(counts, closing soon, needs re-verification, queues), creates a listing from the
form, publishes it from the table (the public page renders immediately), archives
it, and every step appears in the audit log; editing an Uzbek title shows the old
alphabet warning for `sh` and `o'`; hiding a reported listing drafts it and clearing
the queue; converting a suggestion creates a draft. No console errors.

**Stage 8, 2026-12-03.** Save/unsave with optimistic UI and shared state, `/saved`
sorts, report dialog, suggestion form, daily-limit message, `reported_hold` after
three reports; 193 tests; browser-verified.

**Stage 7, 2026-12-03.** Detail page, 7/7 checklist, guest prompt, closed/archived,
404 page, canonical + hreflang + JSON-LD; Lighthouse SEO 100 / A11y 100 / BP 100.

**Stages 5-6, 2026-12-02/03.** Search p95 235 ms; typo and alphabet fixtures; Explore
filters, sort, infinite scroll and Home verified in the browser.

**Stage 4, 2026-12-02.** Signup -> onboarding -> profile -> reset -> delete verified
with Mailpit; theme and language switching work.

## Next stage

Stage 10 - CSV import and Telegram post generator.
