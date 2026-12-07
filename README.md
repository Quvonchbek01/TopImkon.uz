# TopImkon.uz

TopImkon helps students and young professionals in Uzbekistan discover scholarships, internships, exchange programmes, grants, courses and other opportunities. Production: https://topimkon.uz.

## Project documents

Read `AGENTS.md` + `PROGRESS.md` first. Then open only the relevant sections of `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `DESIGN.md` or `STAGE_PROMPTS.md`. `DEFERRED.md` is post-launch backlog; `animationdsgn.md` is optional design research.

## Stack

- Next.js App Router + TypeScript
- Supabase (Postgres, Auth, RLS, `pg_cron`)
- Tailwind CSS, shadcn/ui, lucide-react
- next-intl: Uzbek, Russian, English
- Zod, TanStack Query
- Vitest, Playwright, GitHub Actions
- Production hosting: Netlify; domain: `topimkon.uz`

See `ARCHITECTURE.md` for detailed service, schema, security and deployment decisions.

## Local setup

Requirements: Git, Node version compatible with the lockfile/Next.js package, npm, and Docker Desktop for local Supabase.

```powershell
npm install
Copy-Item .env.example .env.local
npm run supabase:start
npm run db:reset
npm run dev
```

Open the local URL printed by Next.js (usually `http://localhost:3000`, redirected to the default locale).

Add the local Supabase URL and keys printed by `supabase status` to `.env.local`. Never commit `.env.local` or production secrets.

> Script names can change. `package.json` is authoritative; check it before using a command copied from an older note.

## Useful checks

```powershell
npm run check
npm run build
npm run test:e2e
```

E2E tests require the local Supabase stack and any build/browser prerequisites defined by the project scripts. Run the DB integration tests with the local stack active.

## Database

- Migrations live in `supabase/migrations/`; use new numbered migrations only.
- Never edit a migration already applied to production.
- `supabase/seed.sql` contains demo data for local development only. Never seed demo records into production.
- Production migration status must be checked with the Supabase CLI before assuming a migration is applied. For this project, `0014` and `0015` add the application-fee field/filter; `PROGRESS.md` says to verify their remote status.
- Every user-owned table must have RLS. The service-role key is server-only.

## Authentication

Production owner-confirmed status (2026-12-08): Brevo SMTP is configured and Google OAuth is completed. If setting up a new environment, use the provider steps in `ARCHITECTURE.md` and the Supabase dashboard. Do not copy production secrets into docs or source control.

## Admin

The admin panel is under `/{locale}/admin`. Admin/editor permissions are checked server-side. The first admin role is managed through the protected database process described in the relevant architecture/deployment docs; do not expose role management to ordinary users.

## Design system

`src/styles/tokens.css` is the color-token source of truth; the TypeScript token mirror and contrast tests must stay synchronized. `DESIGN.md` describes usage, not duplicate hex values. `/[locale]/dev/design` is staff-only in production.

## Production and launch

Production is deployed on Netlify at https://topimkon.uz and uses the production Supabase project. Follow `docs/DEPLOY.md`, `docs/DEPLOY_NETLIFY.md`, `docs/BACKUPS.md` and `docs/LAUNCH_CHECKLIST.md` for operational steps.

MVP is not considered launch-ready until the content gate is met: **at least 150 published real opportunities**; at least 10 of 14 types; at least 70% verified in the last 30 days; every listing has an official source link; demo data is absent. Sentry is optional and belongs to Later.

Current status and items needing verification: `PROGRESS.md`.

## Troubleshooting

| Symptom | First check |
|---|---|
| Port 3000 busy | Start dev on another port using the Next.js CLI option. |
| PowerShell blocks `npm.ps1` | Use `npm.cmd` or adjust the current-user execution policy if appropriate. |
| Types/lint fail after pull | Install dependencies, then run `npm run check`. |
| Build runs out of memory on Windows | Close heavy apps; if needed set `NODE_OPTIONS=--max-old-space-size=3072` for the build process. |
| Supabase connection fails | Check Docker/local stack status and `.env.local`; never paste secret values into chat. |
| Production behavior differs from local | Check Netlify deploy status, environment variables, remote migrations and server logs. |
