# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 120 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-02
**Current stage:** Stage 1 done (next: Stage 2 — Database schema and security)
**Release target:** MVP v1.0 (Stages 1-12)

## Stage status

| Stage | Name | Status | Notes |
|---|---|---|---|
| 1 | Foundation + hosting test | done | app shell, tokens, i18n in the new Uzbek alphabet, MVP routes, design/contrast page, CI; hosting decision logged |
| 2 | Database schema and security | todo | |
| 3 | Seed data and helpers | todo | |
| 4 | Auth, profile, onboarding | todo | |
| 5 | Search backend and URL filters | todo | |
| 6 | Explore and Home UI | todo | |
| 7 | Detail page and eligibility | todo | |
| 8 | Saved, suggest, report | todo | |
| 9 | Admin panel (core) | todo | |
| 10 | CSV import and Telegram post generator | todo | |
| 11 | Hardening | todo | |
| 12 | Deployment and launch | todo | |
| 13-17 | Plus (tracker, notifications, saved searches, For You, abuse protection/analytics) | blocked until MVP launch | |
| L1 | TopImkon Assistant (voice + text, platform actions, web research) | Later: blocked until Plus done and decisions logged | |

Status values: todo / in progress / Part A done / done.

## Content launch gate (owner updates)

- Published real listings: 0 / 150
- Types covered: 0 / 10
- Verified in last 30 days: 0%
- Demo data deleted: no

## Key decisions (short; full log in PROJECT_SPEC.md section 18)

- Production host: **Netlify Free**; Vercel Hobby for development/previews only;
  Cloudflare Workers not selected (size risk, OpenNext/Next 16 unverified).
- `deadline_type` default is `unknown`, never `fixed`.
- Next.js 16 uses `src/proxy.ts` (renamed from `middleware.ts`); locale routing only.
- **Uzbek alphabet:** all UI text uses the new Latin alphabet (ö ğ ş ç,
  apostrophe ’; law No. O‘RQ-1184). `npm run i18n:check` rejects the old forms in
  `uz.json`. Search will accept old and new spellings through `normalize_uz`
  (Stage 5); listing text is never auto-converted.
- The v2 documents are the source of truth; the v1 implementation is archived at tag
  `archive/v1-stage1-2` (commit `58b8fec`) and is not used.

## Known issues / open items

- **Actual hosting deployment not executed.** Stage 1 built and measured the app
  locally; deploying to Vercel Hobby and Netlify needs the owner's accounts
  (or tokens). The decision is logged; the deploy is the first item to verify in
  Stage 12 or as soon as an account is available.
- Home has no closing-soon/featured listing strips yet: they depend on the Explore
  data layer and arrive in Stage 6.
- `/dev/design` is enabled in development and hidden in production builds; it must
  be removed or protected before launch (Stage 11).
- There is no database yet. Supabase and `supabase/migrations` start in Stage 2.
- The design page labels the contrast pairs in English; it is a developer-only screen.

## How to run the project

```powershell
npm install
Copy-Item .env.example .env.local   # optional in Stage 1
npm run dev                         # http://localhost:3000 -> /uz
npm run check                       # typecheck + lint + i18n + tests + Prettier
npm run build
```

On a low-RAM Windows machine: `$env:NODE_OPTIONS='--max-old-space-size=3072'; npm run build`.

Verification on 2026-12-02: typecheck, lint, i18n (new Uzbek alphabet, 130 keys × 3),
29 unit tests, Prettier and the production build pass. The design page reports 0 contrast
failures in both themes. The app was checked in uz/ru/en, light/dark and at 360px
(`scrollWidth === clientWidth`, no horizontal overflow). The new alphabet glyphs
`ö ğ ş ç ’` render in Manrope, and the design page also renders the old forms
`oʻ gʻ ʼ` for user content.

## Next stage

Stage 2 — Database schema and security.
