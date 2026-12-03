# TopImkon.uz

TopImkon helps students and young people from Uzbekistan find scholarships,
internships, exchange programmes and competitions in one place — in Uzbek,
Russian and English.

This repository is being built in stages. **Stages 1–11 are complete**: the app
shell, design system, three-language routing, the MVP database schema with
triggers, RLS and database tests, 40 demo listings, the Supabase clients, shared
Zod schemas, `/api/health`, auth with profile and onboarding, the search backend
(full-text + filters + facets + keyset pagination), the Explore and Home UI, the
listing detail page with the eligibility checklist, saved items (`/saved`),
suggest and report forms with the `reported_hold` rule, the admin panel
(dashboard, listing CRUD, reports and suggestions queues, audit log), CSV import,
the Telegram post generator, and the Stage 11 hardening pass (sitemap, robots,
Open Graph image, security headers, Sentry switch, RLS tests and Playwright
end-to-end tests). Stage 12 deploys it. Read `AGENTS.md`, `PROGRESS.md`,
`DEFERRED.md` and `STAGE_PROMPTS.md` before changing anything.

---

## 1. What you need installed

| Tool    | Version                            | How to check    |
| ------- | ---------------------------------- | --------------- |
| Node.js | 20.9 or newer (22 LTS recommended) | `node -v`       |
| npm     | ships with Node.js                 | `npm -v`        |
| Git     | any recent version                 | `git --version` |

Editor: VS Code with the "Prettier" and "ESLint" extensions is recommended.
`npm run format` rewrites files before you commit.

## 2. First run

```bash
# 1. Go to the project folder
cd TopImkon.uz

# 2. Install dependencies
npm install

# 3. Create your local environment file (optional in Stage 1)
#    Windows (PowerShell):  Copy-Item .env.example .env.local
#    macOS / Linux:         cp .env.example .env.local

# 4. Start the development server
npm run dev
```

Open <http://localhost:3000> — you are redirected to <http://localhost:3000/uz>.
Other languages: `/ru` and `/en`.

Stage 1 does not need Supabase yet. The Supabase values in `.env.local` become
required in Stage 2/3.

## 3. Scripts

| Command                | What it does                                              |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Development server with hot reload on port 3000           |
| `npm run build`        | Production build (also type-checks the project)           |
| `npm run start`        | Serves the production build (run `build` first)          |
| `npm run typecheck`    | TypeScript only, no output files (`tsc --noEmit`)         |
| `npm run lint`         | ESLint with the Next.js rules                             |
| `npm test`             | Unit tests once (`vitest run`)                            |
| `npm run test:watch`   | Unit tests in watch mode                                  |
| `npm run i18n:check`   | Fails if the uz/ru/en message files differ                |
| `npm run format`       | Rewrites files with Prettier                              |
| `npm run format:check` | Fails if a file is not Prettier-formatted                 |
| `npm run check`        | typecheck + lint + i18n + tests + Prettier check          |

`npm run check` and `npm run build` must both pass before you push. CI runs the
same commands plus a build on GitHub Actions (`.github/workflows/ci.yml`).

Production builds use webpack (`next build --webpack`); the development server
uses Turbopack. Next 16.4's Turbopack production output failed at runtime on this
machine (module-factory error), while the webpack build works reliably.

On a low-RAM Windows machine the build can run out of memory. Use:

```powershell
$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build
```

## 4. Stack

- Next.js 16 (App Router) with React 19 and TypeScript strict
- Tailwind CSS 4 with design tokens as CSS variables
- shadcn/ui-style primitives (`components.json`) and lucide-react icons
- next-intl for `uz` (default), `ru`, `en`
- TanStack Query provider for later infinite lists and optimistic updates
- Vitest for unit tests; ESLint 10 flat config; Prettier

## 5. Project structure

```
src/
  app/
    globals.css              Tailwind entry: tokens + base styles
    icon.svg                 Brand mark used as the favicon
    api/health/route.ts      database health check
    [locale]/                every page lives under /uz, /ru, /en
      layout.tsx             <html>, Manrope, providers, header, footer, tabs
      page.tsx is in (public)/  Home (hero, shortcuts, how it works, trust)
      (public)/              explore, opportunities/[slug], about, privacy, terms,
                             contact, suggest
      (account)/             saved, profile, onboarding
      auth/                  login, signup, reset
      admin/                 admin panel (Stage 9)
      dev/design/            tokens, components, glyph test, contrast table
      error.tsx              Error boundary for the locale segment
      not-found.tsx          404 inside the layout
      [...rest]/page.tsx     Sends unknown locale paths to that 404
  components/
    layout/                  header, nav, language switcher, tabs, footer, logo
    providers/               TanStack Query provider
    search/                  search form
    theme/                   theme provider + toggle
    ui/                      button, badge, card, input, skeleton
  lib/
    database.types.ts        generated from the local schema (`npm run db:types`)
    date.ts                  Asia/Tashkent calendar helper
    design/tokens.ts         machine-readable mirror of the CSS tokens
    i18n/                    next-intl routing, request config, metadata helper
    opportunity/             taxonomy and type colours
    supabase/                server, browser and service-role clients
    validation/              shared Zod taxonomy, opportunity and profile schemas
    navigation.ts            active-link helper
    site.ts                  site name, URL and domain
    theme.ts                 theme constants and storage key
    utils.ts                 class-name helper
  messages/                  uz.json, ru.json, en.json (same keys, checked in CI)
  styles/tokens.css          design tokens as CSS variables (light + dark)
  proxy.ts                   locale routing (Next.js 16 `proxy` convention)
supabase/
  config.toml                local stack settings; seed enabled
  migrations/                0001–0006: MVP schema, triggers, RLS, pg_cron archive
  seed.sql                   40 demo listings and 120 translations
tests/                       Vitest suites (unit tests + `db.test.ts` for RLS,
                             daily limits, the nationality trigger, archive job
                             and staff roles)
scripts/check-i18n-keys.mjs  message-file parity check used by CI
```

## 6. Languages

- Locales: `uz` (default), `ru`, `en`; the prefix is always in the URL.
- All interface text lives in `src/messages/<locale>.json`.
- Add a key to **all three** files, then read it with `useTranslations` in client
  components or `getTranslations` in server components.
- `npm run i18n:check` fails when a key is missing in one language, a value is
  empty, or ICU placeholders differ between languages.
- Uzbek uses the **new Latin alphabet** (`ö`, `ğ`, `ş`, `ç`) and the apostrophe
  `’` (law No. O‘RQ-1184). `npm run i18n:check` fails if `uz.json` still contains
  the old forms (`oʻ`, `gʻ`, `o'`, `g'`). Search will understand both spellings
  from Stage 5; stored listing text is never converted automatically.

## 7. Database (Supabase)

Stages 2–3 add the MVP schema, 40 demo listings and the archive job. Migrations live in `supabase/migrations` (0001–0006) and are applied in order; never edit a migration that was already applied.

### Local database

1. Start Docker Desktop.
2. `npm run supabase:start` — prints the API URL and keys.
3. Put `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` into `.env.local`.
4. `npm run db:reset` — applies every migration and loads `supabase/seed.sql` (40 demo listings, 120 translations).
5. `npm run db:types` — regenerates `src/lib/database.types.ts` after schema changes.

`/api/health` returns `{ "status": "ok", "db": "ok" }` when the database is reachable; an uptime monitor can call it every few minutes. The `pg_cron` job `archive-expired-daily` archives fixed-deadline listings after seven full Asia/Tashkent days.

### Demo data

`supabase/seed.sql` is clearly labelled demo content: all 40 listings have `is_demo = true`, fictional organizations, example.org URLs, all 14 types, and the lifecycle edge cases (rolling, unknown, yearly-recurring, one closed within the grace period, one archived, UZ-eligible false). Never run it against production; delete demo rows before launch.

### Hosted Supabase project

1. Create a project at supabase.com.
2. `npx supabase link --project-ref <project-ref>`.
3. `npx supabase db push` — applies the same numbered migrations.
4. Copy the project URL and keys into `.env.local` locally and into the hosting dashboard in production. Never commit them.

### First admin

Create the first user (sign up on `/uz/auth/signup` or add one in the Supabase dashboard), copy its UUID from **Authentication → Users**, then run this in the SQL editor:

```sql
insert into public.admin_roles (user_id, role) values ('<user-uuid>', 'admin');
```

For a helper who may edit listings but not manage roles, use the same visit with `role = 'editor'`. In the local stack you can also open **Studio** (`http://127.0.0.1:54323`, `supabase status`), table `admin_roles`, and insert the row there.

`admin_roles` is service-role only, so it is written from the SQL editor / Studio, not from the app. The panel is at `/{locale}/admin`: dashboard, listings (create, edit, publish, archive, verify, feature), the reports queue (dismiss, hide, archive), the suggestions queue (convert to draft, reject) and the append-only audit log. Every page and every action re-checks the role on the server; a signed-in non-staff user is sent back to `/profile` with a short "no permission" note, and a guest is sent to login.

### Database tests

`npm test` loads `.env.local` and runs `tests/db.test.ts` against the local stack: guest visibility, cross-user isolation, the 6th report/suggestion limit, the `uzbekistan_eligible` trigger, the archive job, and the editor/admin boundary. Without a running stack the suite is skipped.

## 8. Authentication (Stage 4)

Email/password, password reset and Google sign-in use Supabase Auth. Sessions
live in cookies; `src/proxy.ts` refreshes them and redirects guests away from
`/saved`, `/profile`, `/onboarding` and `/suggest`, remembering the original URL
in `?next=`.

### Email delivery (Brevo SMTP)

Supabase's built-in sender is limited. Configure Brevo in the Supabase dashboard:

1. Create a free Brevo account → **SMTP & API** → **SMTP** and copy the host,
   port, login and SMTP key.
2. Supabase Dashboard → **Project Settings → Authentication → SMTP Settings**:
   host `smtp-relay.brevo.com`, port `587`, the Brevo login as username, the SMTP
   key as password, and a sender address you own.
3. Send a test email from the same screen.

### Google OAuth

1. Google Cloud Console → **APIs & Services → Credentials** → create an **OAuth
   client ID** (Web application).
2. Add the authorised redirect URI:
   `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Supabase Dashboard → **Authentication → Providers → Google**: enable it and
   paste the client ID and secret.
4. Supabase → **Authentication → URL Configuration**: Site URL
   `http://localhost:3000`; redirect URLs `http://localhost:3000/**` and your
   production domain with `/**`.

The app sends OAuth users to `/{locale}/auth/callback`, which exchanges the code
and continues to onboarding or the page they requested. The same callback accepts
`token_hash` + `type` links, so a Supabase email template that uses
`{{ .TokenHash }}` also works (and can be opened in another browser).

### Password reset

1. The visitor enters an email on `/{locale}/auth/reset`.
2. Supabase mails the link; it returns through `/{locale}/auth/callback`.
3. A signed-in visitor lands on `/{locale}/auth/update-password` and sets a new
   password. The old password stops working immediately.

### Account features

- `/onboarding`: three skippable steps (education; field, GPA and certificates;
  interests and funding need). Saving marks the profile as onboarded.
- `/profile`: edits every profile field, certificates, interests, funding need;
  shows a completeness bar; the language and theme controls apply immediately.
- **Export** downloads a JSON file of the profile, saved items, reports and
  suggestions (`/api/account/export`).
- **Delete account** requires typing `DELETE`; it removes the auth user and all
  cascaded rows. This cannot be undone.

## 9. Design system

- Colours, spacing, radii and shadows are CSS variables in
  `src/styles/tokens.css`, mapped to Tailwind classes by the `@theme inline`
  block at the end of the same file.
- Dark mode uses `<html data-theme="dark">`. The choice is stored in
  `localStorage` and applied before the first paint, so there is no colour
  flash.
- Font: Manrope via `next/font` (self-hosted, no runtime request to Google).
- Open **`/uz/dev/design`** while `npm run dev` runs to see the palette, the type
  scale, buttons, badges, cards, skeletons, the Uzbek glyph test and the
  **computed contrast table** from DESIGN.md section 2.7 in both themes.
- The design page returns 404 in production unless
  `NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM=true` is set for a short review.
- `tests/contrast.test.ts` fails if the CSS tokens, the TypeScript mirror or the
  AA contrast pairs drift apart.

## 10. Hosting decision (Stage 1 spike)

- **Vercel Hobby** is used for development and previews only. Its current terms
  restrict it to personal, non-commercial use.
- **Netlify Free is the production target.** It runs the standard Next.js build
  (the same `npm run build` used here), allows commercial use and has no 3 MB
  Worker script limit.
- **Cloudflare Workers (OpenNext) was not selected in Stage 1.** The built Next
  output is already about 2.1 MB gzipped (`.next/server` + `.next/static`) before
  Supabase, Zod schemas and the admin panel are added — close enough to the
  ~3 MB Worker limit to risk a late migration — and OpenNext support for this
  Next.js version was not verified.
- Measured on 2026-12-02 (Windows, Node 26): 15 client JS chunks = 683.7 KB raw
  / **212.5 KB gzip**; `.next/server` = 6.78 MB raw / **1.87 MB gzip**;
  `.next/static` = 0.77 MB raw / 0.29 MB gzip. The real Vercel/Netlify deployment
  still has to be run from the owner's hosting account; see `PROGRESS.md`.

## 11. What is not built yet

The database and demo content exist, and `/explore` shows the open published
demo listings as a temporary server-rendered list. Login, the profile and
onboarding, the full filter UI, the detail page, saving, search alerts and the
admin panel are still to come. Their routes exist with a translated title and a
neutral "will be filled in a later stage" note. The `/dev/design` page is the
only developer-facing screen and is hidden in production.

## 12. Troubleshooting

| Problem                                   | Fix                                                                                                                           |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `npm run start` says the build is missing | Run `npm run build` first                                                                                                     |
| Port 3000 is busy                         | `npm run dev -- -p 3001`, then open localhost:3001                                                                            |
| Node version error during install         | Install Node 22 LTS (`node -v` must be ≥ 20.9)                                                                                |
| `npm` says `npm.ps1 cannot be loaded`     | PowerShell blocks scripts. Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or call `npm.cmd` instead of `npm` |
| Lint or types fail after pulling          | `npm install`, then `npm run check`                                                                                           |
| Text looks unstyled                       | Restart `npm run dev` after CSS/Tailwind changes                                                                              |
| Build runs out of memory on Windows       | `$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build`                                                                |
