# PROGRESS.md: TopImkon.uz project status

> The coding AI updates this file at the end of every stage (AGENTS.md section 5). Keep it under 120 lines. A new chat can resume from this file alone.

**Last updated:** 2026-12-02
**Current stage:** not started (next: Stage 1 — Foundation + hosting test)
**Release target:** MVP v1.0 (Stages 1-12)

## Stage status

| Stage | Name | Status | Notes |
|---|---|---|---|
| 1 | Foundation + hosting test | todo | rebuild the foundation to v2 |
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

- Hosting target: (decided in Stage 1)
- v2 documents adopted on 2026-12-02; MVP is Stages 1-12, Plus is 13-17, the Assistant is Later.

## Known issues

- The repository still contains the v1 Stage 1-2 implementation (app shell, migrations 0001-0009,
  Plus tables and Plus routes). It conflicts with v2 (Plus tables in MVP, 5 bottom tabs, a
  query-time Uzbekistan flag, 3 search vectors). **Stage 1 removes the old app, migrations,
  seed and tests and rebuilds the foundation to v2.** The old work is recoverable in git at
  commit `58b8fec` / tag `archive/v1-stage1-2`.
- Local Supabase volume still holds the old v1 schema; it is reset when Stage 2 applies the new
  migrations.

## How to run the project

(filled in by the AI after Stage 1: install, dev server, tests, migrations)

## Next stage

Stage 1 — Foundation + hosting test.
