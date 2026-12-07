# DEFERRED.md â€” postponed work

> This file contains intentional post-launch work and non-blocking improvements only. Current launch blockers belong in `PROGRESS.md`. Do not duplicate completed setup tasks here.

## Later / optional

| Item | Why postponed | Resume when |
|---|---|---|
| Sentry error monitoring | Optional observability; the app can launch without it. Existing env switch is already present. | After MVP launch, if production error visibility is needed. |
| Stricter nonce-based CSP | Could force dynamic rendering and reduce caching. | A measured security need justifies the trade-off. |
| Remove legacy polyfills | Depends on framework/browser support. | A Next.js upgrade makes removal safe. |
| Per-route translation namespace trimming | Risk of missing client strings; optimize only with tests. | Bundle measurements show translation payload is material. |
| Broader Playwright coverage | MVP has only the critical flows recorded in the previous log. | After launch or when a high-risk flow changes. |
| Full keyboard/200% zoom automation | Manual checks exist; automation requires extra harness. | Accessibility audit identifies repeatable gaps. |
| Larger search load test | Previous benchmark used a small fixture set. | Dataset grows materially or search latency regresses. |
| Bulk CSV import optimization | Current import path is adequate for the launch threshold. | Import volume grows beyond roughly 1,000 rows or measured bottlenecks appear. |
| Admin role-management UI | Roles can be managed through the protected database/admin process. | More staff members need self-service role management. |
| Dedicated report restore control | Existing status editing can restore a listing. | Admin workflow shows this is confusing or error-prone. |
| Automatic Telegram publishing | MVP generates copy-ready text; posting remains manual. | Owner chooses a bot/channel workflow and permission model. |
| Email/in-app notifications and deadline reminders | PLUS stages 14â€“15. | After MVP launch; follow the PLUS stage order. |
| Application tracker | PLUS Stage 13. | After MVP launch. |
| Saved searches and alerts | PLUS Stage 15; depends on notification engine. | After tracker/notification prerequisites. |
| For You personalization | PLUS Stage 16; needs profile/behavior data. | After real usage data exists. |
| Turnstile, Upstash and PostHog | PLUS Stage 17; add only when justified by abuse/traffic. | After MVP launch and usage review. |
| TopImkon Assistant (text, actions, web research, voice) | Requires Plus foundations, demand evidence and an explicit AI cost/provider decision. | All prerequisites in `PROJECT_SPEC.md` Â§19.8 are met. |
| Mobile app, payments/sponsored listings, organization accounts, scrapers/RSS | Product ideas only; not approved scope. | Owner explicitly promotes an item and updates the spec. |

## Performance / maintenance backlog

- Re-measure Lighthouse on production before optimizing. Historical scores are in the previous `PROGRESS.md` source; do not treat them as current.
- Optimize only measured bottlenecks. Avoid speculative refactors and extra dependencies.
- Regenerate database types with the project's pinned Supabase CLI when a reliable, reproducible generator path is established.

## Rules

- When an item is completed, remove it from this list and record the result in `PROGRESS.md` if it changes current state.
- When adding an item, state the reason and a concrete trigger for revisiting it.
- Do not place MVP launch blockers here.
