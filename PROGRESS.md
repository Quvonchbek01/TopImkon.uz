# PROGRESS.md — current project state

> Keep this file short (target ≤100 lines). Update only current state; put durable product rules in `PROJECT_SPEC.md` and technical details in `ARCHITECTURE.md`.

**Last reconciled:** 2026-12-08 (owner corrections applied)  
**Release:** MVP, Stage 12 deployed; launch gate not yet met.  
**Production:** https://topimkon.uz (Netlify + production Supabase).

## Current truth

- Brevo SMTP: **configured**.
- Production Supabase: **connected**; project ref `grqowerwtulrsgyrvpxa`.
- Google OAuth: **configured/completed** (owner-confirmed).
- Sentry: optional; **LATER**, not an MVP blocker.
- Required MVP content: **at least 150 published real opportunities** (no upper limit).
- **Live count 2026-12-08** (measured from the production search facets): **43 published opportunities in 15 countries, 11 of 14 types**. At least **107 more** listings are needed.
- Type coverage 11/14: missing `scholarship_phd`, `grant`, `job_entry`. (Requirement is 10/14, so the type gate is met; adding these three types "tops it up".)
- Home "at a glance" numbers are now **live** from the database (count, countries, type count); message values (`trust*Value`) are only fallbacks.
- Demo listings were reported deleted on 2026-12-04; verify production before public launch.

## Stage status

| Stage | Scope | Recorded status |
|---|---|---|
| 1–11 | Foundation through hardening | Done in prior progress log |
| 12 | Deployment | Deployed; launch gate remains |
| 13–17 | PLUS: tracker, notifications, saved searches, For You, abuse protection/analytics | Not started; blocked until MVP launch |
| L1 | TopImkon Assistant | LATER; prerequisites in `PROJECT_SPEC.md` §19 |

## Known open items to verify / finish

1. Reach **≥150 published real opportunities** (now 43); every listing needs official source/application links, at least 10 types represented (met: 11), and ≥70% verified within the last 30 days.
2. ~~Migrations `0014`/`0015`~~ — **done 2026-12-08**: `supabase db push --linked --yes` applied both; the `fee` filter works on production.
3. Confirm UptimeRobot (or equivalent) is monitoring `/api/health` and that Search Console sitemap submission is complete. The previous log did not establish completion.
4. Re-run launch checks on production: signup + email confirmation, Google sign-in, password reset, admin permissions, Explore filters, detail links, sitemap/robots, mobile layout, and health endpoint.
5. Re-measure mobile Lighthouse on the live site. Previous recorded scores were Home 84, Explore 71, Detail 72; these are historical measurements, not current results.
6. Recheck the current `npm run check`, build, DB integration tests and E2E results after the latest changes.

## Production facts from the last deployment record

- Host: Netlify Free; domain `topimkon.uz`; `www` redirects to apex.
- Database: Supabase project `grqowerwtulrsgyrvpxa`, region `eu-central-1`.
- Last recorded remote migrations: 15 (0001-0015; verified 2026-12-08).
- Auth email: Brevo SMTP, sender `no-reply@topimkon.uz` (owner reconfirmed configured).
- Google OAuth: owner reconfirmed complete.
- Demo data: previously deleted; re-verify before launch.

## Local development (verify script names against `package.json`)

```powershell
npm install
Copy-Item .env.example .env.local
npm run supabase:start
npm run db:reset
npm run dev
```

Useful checks recorded in the project: `npm run check`, `npm run build`, `npm run test:e2e`. E2E requires the local Supabase stack and a production build.

## Next action

Refresh the live admin content count and verify remote migrations `0014`/`0015`; then continue the launch checklist. Do not start PLUS until every MVP launch gate is met.
