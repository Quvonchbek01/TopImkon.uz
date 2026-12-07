# STAGE_PROMPTS.md â€” compact agent prompts

> Use only after checking `PROGRESS.md`. MVP stages 1â€“12 are recorded as completed/deployed; do not rerun them blindly. Current remaining work is in `PROGRESS.md`. Each prompt should load only relevant sections, not every document.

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

## MVP stages (historical reference; stages 1â€“12 are marked done/deployed)

| Stage | Scope | Read only |
|---|---|---|
| 1 | Foundation, app shell, i18n, design tokens, hosting spike | Architecture Â§Â§2â€“4; Design Â§Â§1â€“5 |
| 2 | Database schema, constraints, RLS | Architecture Â§5; Project Spec Â§Â§4â€“5 |
| 3 | Demo seed, Supabase helpers, validation, health endpoint, archive job | Architecture Â§Â§5, 9; Project Spec Â§6 |
| 4 | Auth, profile, onboarding | Project Spec Â§9; Architecture Â§8 |
| 5 | Search RPC, normalization, URL filters, facets, cursor | Project Spec Â§Â§4, 8; Architecture Â§Â§6â€“7 |
| 6 | Home and Explore UI | Project Spec Â§Â§8, 10; Design Â§Â§4â€“6 |
| 7 | Detail page and eligibility | Project Spec Â§Â§5, 7, 10; Architecture Â§7 |
| 8 | Saved, suggest, report | Project Spec Â§Â§9â€“10; Architecture Â§5 |
| 9 | Admin CRUD, moderation queues, audit | Project Spec Â§11; Architecture Â§5 |
| 10 | CSV import and manual Telegram post generator | Project Spec Â§Â§6, 11 |
| 11 | SEO, security, performance, accessibility, tests | Project Spec Â§15; Architecture Â§Â§11â€“15; Design Â§7 |
| 12 | Deploy, backups, launch checklist and content gate | README; Architecture Â§Â§3, 16â€“18; Project Spec Â§6 |

## Current launch gate

```text
Finish only the remaining MVP launch items in PROGRESS.md. The content requirement is at least 150 published real opportunities (minimum, not a cap), at least 10/14 types, at least 70% verified in the last 30 days, official source links on every listing, and no demo data. Brevo SMTP, production Supabase and Google OAuth are already configured (owner-confirmed). Sentry is optional LATER, not a blocker. Verify remote migrations 0014/0015 before relying on the application-fee filter. Do not start PLUS until the gate passes.
```

## PLUS stages (do not start before MVP launch)

| Stage | Scope | Read only |
|---|---|---|
| 13 | Application tracker (Kanban/list, notes, reminder date) | Project Spec Â§Â§3, 10; Architecture Â§Â§5, 9 |
| 14 | Notification queue, email/in-app delivery, unsubscribe | Project Spec Â§12; Architecture Â§Â§9â€“10 |
| 15 | Saved searches and deadline reminders | Project Spec Â§Â§8, 12; Architecture Â§Â§9â€“10 |
| 16 | For You scoring and behavior events | Project Spec Â§13; Architecture Â§Â§5â€“7 |
| 17 | Turnstile, Upstash rate limits, PostHog | Architecture Â§Â§2, 12â€“15 |

## Later: TopImkon Assistant

Do not implement until `PROJECT_SPEC.md` Â§19.8 prerequisites are met and the owner approves provider, monthly cost cap, web-search provider, history retention and voice approach. Implement in separate tested phases: text/read-only â†’ confirmed actions â†’ sourced web research â†’ voice. Never give it admin powers.

## Fix prompt

```text
Fix only this issue. Context: [what I did]. Expected: [result]. Actual: [error/screenshot]. Follow AGENTS.md. Identify the root cause, make the smallest fix, add a regression test if practical, and give one verification step. Do not change unrelated code.
```

## Change request prompt

```text
I want to change: [request]. First identify the exact affected sections in PROJECT_SPEC.md, ARCHITECTURE.md and DESIGN.md. Recommend MVP/PLUS/LATER and explain scope/cost/security impact. Do not code yet. After approval, update the canonical docs and decision log, then implement the smallest complete change.
```
