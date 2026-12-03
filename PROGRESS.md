# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 180 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-03
**Current stage:** Stage 8 done (next: Stage 9 — Admin panel, core)
**Release target:** MVP v1.0 (Stages 1-12)

## Stage status

| Stage | Name | Status | Notes |
|---|---|---|---|
| 1 | Foundation + hosting test | done | shell, tokens, i18n in the new Uzbek alphabet, MVP routes, design/contrast page, CI; hosting decision logged |
| 2 | Database schema and security | done | migrations 0001-0005: MVP tables, constraints, triggers, RLS, staff helpers; DB tests pass |
| 3 | Seed data and helpers | done | 40 demo listings + translations, Supabase clients, Zod schemas, `/api/health`, pg_cron archive job |
| 4 | Auth, profile, onboarding | done | email/password, Google button, reset, session proxy, 3-step onboarding, profile, export, delete |
| 5 | Search backend and URL filters | done | 0007: `normalize_uz`, search vector triggers, 10 filters, facets, keyset cursor, lifecycle, coarse eligibility pre-filter; p95 235 ms |
| 6 | Explore and Home UI | done | quick chips, filter sheet/sidebar, sort, infinite scroll, OpportunityCard, Home sections; browser-verified |
| 7 | Detail page and eligibility | done | 0008 + 0009; `checkEligibility` + shared-fixture test; detail page, checklist, countdown, markdown, JSON-LD/hreflang; Lighthouse SEO 100 |
| 8 | Saved, suggest, report | done | save/unsave with optimistic UI + `/saved` (sortable); `/suggest`; report dialog with daily-limit message; 0010 `reported_hold` trigger + public read policies; 0011 search `ids`; RLS + limit tests |
| 9 | Admin panel (core) | next | |
| 10 | CSV import and Telegram post generator | todo | |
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

- Eligibility is TypeScript only; SQL keeps a coarse pre-filter (shared fixture test).
- View counter: `record_opportunity_view` RPC (0009), once per session.
- Markdown: small hand-written safe parser, no dependency.
- Saved items: plain INSERT (not upsert) because users have no UPDATE grant on `saved_opportunities`.
- Three open reports (distinct users) set `status = 'reported_hold'` by trigger
  (0010), which hides it from every public read; staff see it in Stage 9.
- Public reads now exclude `reported_hold` (and archived rows for guests) on
  opportunities, translations and organizations.
- Search RPC accepts an optional `ids` list (0011) so `/saved` reuses the same
  lifecycle rules and card shape as Explore.
- Saved state on cards is one shared client store (`useSyncExternalStore`).
- A `'use server'` file may only export async functions: shared types live in
  `src/lib/saved/types.ts` and `src/lib/user-content/types.ts`.

## Known issues / open items

- **Hosting deployment not executed** (needs the owner's accounts; Stage 12).
- `/dev/design` must be removed or protected before launch (Stage 11).
- Admin panel, CSV import, Telegram generator: Stages 9-10.
- Google OAuth and Brevo SMTP are coded but untested locally (no credentials);
  local email uses Supabase Mailpit.
- No first admin row; README documents the SQL bootstrap.
- `reported_hold` listings have no manual review UI yet (Stage 9 reports queue).
- The local `db:types` output differs from the committed file (CLI formatting);
  keep the committed file and edit it by hand when a migration changes types.

## How to run the project

```powershell
npm install
Copy-Item .env.example .env.local   # add the Supabase URL and keys
npm run supabase:start              # Docker Desktop must be running
npm run db:reset                    # migrations 0001-0011 + 40 demo listings
npm run dev                         # http://localhost:3000 -> /uz
npm run check                       # typecheck + lint + i18n + tests + Prettier
npm run build                       # production build (webpack)
```

Health check: `curl http://localhost:3000/api/health` -> `{"status":"ok","db":"ok"}`.
Low-RAM Windows: `$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build`.

## Verification log (latest first)

**Stage 8, 2026-12-03.** Migrations 0010 and 0011 applied locally. `npm run check`
passes with **193 tests** (20 files), including a new DB suite proving: a user only
sees their own saved rows (a guest reads nothing and cannot write), the 6th report
in 24 h is rejected with "daily limit", three open reports move the listing to
`reported_hold` (hidden from guests and the search RPC, and its organization hides
once no public listing remains), and the RPC honours `ids`. Browser check (production
build, 360-1259px): a guest clicking the bookmark gets "Saqlash uçun kiriş" with a
login link that returns to Explore; a signed-in user saves cards (icon turns to
"Saqlangan"), `/saved` lists them by deadline with the sort switch, the state
survives a reload; the report dialog (3 reasons + note) sends and shows the thank-you
message; `/suggest` sends a link and shows the success card; the 6th suggestion in
24 h shows "Kunlik limitga yetdişiz (24 soatda 5 ta)". No console errors.

**Stage 7, 2026-12-03.** Detail page, checklist 7/7 for a complete profile, guest
prompt, closed/archived states, 404 page, canonical + 3 hreflang + JSON-LD.
Lighthouse: SEO 100, Accessibility 100, Best Practices 100. 181 tests.

**Stages 5-6, 2026-12-02/03.** Search: p95 235 ms; typo and alphabet fixtures pass;
Explore filters, sort, infinite scroll and Home sections verified in the browser.

**Stage 4, 2026-12-02.** Signup -> onboarding -> profile -> reset -> delete worked
end to end in the browser with Mailpit; theme and language switching work.

## Next stage

Stage 9 - Admin panel (core).
