# STAGE_PROMPTS.md — compact agent prompts

> Use only after checking `PROGRESS.md`. MVP stages 1–12 are recorded as completed/deployed; do not rerun them blindly. Current remaining work is in `PROGRESS.md`. Each prompt should load only relevant sections, not every document.

## Start / resume

```text
Read AGENTS.md and PROGRESS.md only. Identify the current state and one next action. Then read only the sections of the relevant source document needed for that action. Do not read every Markdown file. Do not code until I approve the next action.
```

## Standard stage prompt

```text
Work on [STAGE / TASK]. Follow AGENTS.md.
1. Read PROGRESS.md and inspect the relevant existing code/tests.
2. Read only the referenced sections of PROJECT_SPEC.md, ARCHITECTURE.md and DESIGN.md.
3. Review the immediately related previous implementation; fix relevant regressions first.
4. Implement the smallest complete solution. Do not add unrelated refactors or features from PLUS/LATER.
5. Add/update tests. Run relevant tests, npm run check and npm run build when feasible; report anything not run.
6. Update PROGRESS.md briefly.
7. Report in Uzbek: what changed, files, commands, verification, remaining risks, next step. Stop and wait.
```

## MVP stages (historical reference; stages 1–12 are marked done/deployed)

| Stage | Scope | Read only |
|---|---|---|
| 1 | Foundation, app shell, i18n, design tokens, hosting spike | Architecture §§2–4; Design §§1–5 |
| 2 | Database schema, constraints, RLS | Architecture §5; Project Spec §§4–5 |
| 3 | Demo seed, Supabase helpers, validation, health endpoint, archive job | Architecture §§5, 9; Project Spec §6 |
| 4 | Auth, profile, onboarding | Project Spec §9; Architecture §8 |
| 5 | Search RPC, normalization, URL filters, facets, cursor | Project Spec §§4, 8; Architecture §§6–7 |
| 6 | Home and Explore UI | Project Spec §§8, 10; Design §§4–6 |
| 7 | Detail page and eligibility | Project Spec §§5, 7, 10; Architecture §7 |
| 8 | Saved, suggest, report | Project Spec §§9–10; Architecture §5 |
| 9 | Admin CRUD, moderation queues, audit | Project Spec §11; Architecture §5 |
| 10 | CSV import and manual Telegram post generator | Project Spec §§6, 11 |
| 11 | SEO, security, performance, accessibility, tests | Project Spec §15; Architecture §§11–15; Design §7 |
| 12 | Deploy, backups, launch checklist and content gate | README; Architecture §§3, 16–18; Project Spec §6 |

## Current launch gate

```text
Finish only the remaining MVP launch items in PROGRESS.md. The content requirement is at least 150 published real opportunities (minimum, not a cap), at least 10/14 types, at least 70% verified in the last 30 days, official source links on every listing, and no demo data. Brevo SMTP, production Supabase and Google OAuth are already configured (owner-confirmed). Sentry is optional LATER, not a blocker. Verify remote migrations 0014/0015 before relying on the application-fee filter. Do not start PLUS until the gate passes.
```

## PLUS stages (do not start before MVP launch)

| Stage | Scope | Read only |
|---|---|---|
| 13 | Application tracker (Kanban/list, notes, reminder date) | Project Spec §§3, 10; Architecture §§5, 9 |
| 14 | Notification queue, email/in-app delivery, unsubscribe | Project Spec §12; Architecture §§9–10 |
| 15 | Saved searches and deadline reminders | Project Spec §§8, 12; Architecture §§9–10 |
| 16 | For You scoring and behavior events | Project Spec §13; Architecture §§5–7 |
| 17 | Turnstile, Upstash rate limits, PostHog | Architecture §§2, 12–15 |

## Later: TopImkon Assistant

Do not implement until `PROJECT_SPEC.md` §19.8 prerequisites are met and the owner approves provider, monthly cost cap, web-search provider, history retention and voice approach. Implement in separate tested phases: text/read-only → confirmed actions → sourced web research → voice. Never give it admin powers.

## Fix prompt

```text
Fix only this issue. Context: [what I did]. Expected: [result]. Actual: [error/screenshot]. Follow AGENTS.md. Identify the root cause, make the smallest fix, add a regression test if practical, and give one verification step. Do not change unrelated code.
```

## Change request prompt

```text
I want to change: [request]. First identify the exact affected sections in PROJECT_SPEC.md, ARCHITECTURE.md and DESIGN.md. Recommend MVP/PLUS/LATER and explain scope/cost/security impact. Do not code yet. After approval, update the canonical docs and decision log, then implement the smallest complete change.
```
