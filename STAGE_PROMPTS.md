# STAGE_PROMPTS.md: copy-paste prompts for TopImkon.uz

## How to use

1. Put `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `DESIGN.md`, `AGENTS.md` and this file in the project root (or upload them to the AI chat).
2. Send the **Kickoff prompt** once.
3. Send **Stage 1**. When the AI finishes, test it, then send **next** (or the next stage prompt below). Each stage prompt is short because the details live in the documents.
4. If something breaks, use the **Fix prompt**. After every few stages, use the **Review prompt**.

Tip: use the strongest model you have for stages 2, 4, 6 and 8 (database, search, personalization, notifications). Easier stages can use a lighter model.

---

## Kickoff prompt (send once)

```
You are the lead engineer for TopImkon.uz. Read these files completely, in this order: AGENTS.md, PROJECT_SPEC.md, ARCHITECTURE.md, DESIGN.md, STAGE_PROMPTS.md.

Then reply (in simple Uzbek, max 15 lines):
1. In your own words: what we are building and for whom (3 lines).
2. The 12 stages in one line each.
3. Any contradictions or gaps you found in the documents, with your proposed decision for each.
4. Confirm you will follow the stage protocol in AGENTS.md (one stage per reply, review the previous stage first, stage report at the end).

Do not write any code yet. Wait for my message "Stage 1".
```

---

## Stage 1: Foundation

```
Stage 1: Foundation. Follow AGENTS.md.

Build:
- Next.js (latest stable at project start, exact versions pinned in the lockfile, App Router) + TypeScript strict + Tailwind + shadcn/ui + lucide-react, ESLint, Prettier, Vitest.
- Folder structure from ARCHITECTURE.md section 4.
- Design tokens from DESIGN.md (CSS variables + Tailwind mapping, light and dark mode, manual theme toggle). Manrope via next/font.
- next-intl with /uz (default), /ru, /en; message files; language switcher; CI check that all three files have the same keys.
- Base layout: mobile top bar + bottom tab bar (Home, Explore, For You, Saved, Profile), desktop top navigation, footer.
- Empty placeholder pages for every route in PROJECT_SPEC.md section 10 (title only).
- A /dev/design page showing: color swatches, typography scale, buttons, badges, cards, skeletons, and the Uzbek glyph test text from DESIGN.md section 3. (Remove or protect it before launch.)
- .env.example, .gitignore, README.md with beginner-friendly setup steps, GitHub Actions ci.yml (typecheck, lint, test, build).

Acceptance:
- npm run dev shows the home page in the three languages, light and dark.
- Uzbek characters oʻ gʻ render correctly in the chosen font.
- typecheck, lint, test, build all pass.
```

## Stage 2: Database

```
Stage 2: Database. Follow AGENTS.md. Start by reviewing Stage 1 and reporting fixes.

Build (ARCHITECTURE.md section 5, PROJECT_SPEC.md sections 4 and 5):
- Supabase migrations: extensions, all tables, foreign keys, check constraints for taxonomy values and cross-field consistency, indexes, triggers (locale-specific search vectors and trigram search_text, saves_count, updated_at, profile creation on signup), RLS policies for every table, safe is_admin() helper. Include separate user-facing notifications storage; never expose the internal delivery queue.
- SQL functions: search_opportunities (can be a first version now; improved in Stage 4), archive_expired (fixed deadlines only). `get_for_you` must derive the user from auth.uid(), not a client-supplied user ID.
- supabase/seed.sql with 40 clearly labeled DEMO listings covering all 14 types, many countries, fields, funding types, deadline types and edge cases (rolling, yearly recurring, unknown, expired, Uzbek eligibility derived from nationality rules). Use clearly fictional demo organizations or real sourced records; never fabricate claims about real organizations.
- Supabase client helpers (server, browser, admin) and generated TypeScript types.
- README section: "How to create the Supabase project and run migrations" in plain steps for a beginner.
- RLS tests: a user cannot read or write another user's rows; guests see only published listings.

Acceptance:
- Migrations run cleanly on an empty Supabase project.
- The seed loads; a simple server-rendered list on /explore shows published demo listings.
- RLS tests pass.
```

## Stage 3: Auth, profile, onboarding

```
Stage 3: Auth, profile, onboarding. Follow AGENTS.md. Review Stage 2 first.

Build (PROJECT_SPEC.md sections 5, 10; ARCHITECTURE.md section 8):
- Email + password sign up, login, password reset, Google OAuth, logout, protected routes, session refresh in the tiny middleware.
- Turnstile on signup and rate limiting on auth endpoints (Upstash).
- Onboarding wizard (max 4 steps, skippable, progress bar) saving to profiles.
- Profile page: edit all fields, language certificates (add/remove with score and optional expiry), interests, funding need, theme and language, completeness bar, data export (JSON), account deletion.
- Zod schemas shared by client and server.

Acceptance:
- A new user can sign up, finish or skip onboarding, edit the profile, switch language and theme, export and delete the account.
- Guests are redirected from account pages to login and back.
- Tests cover profile validation and completeness calculation.
```

## Stage 4: Explore, search, filters

```
Stage 4: Explore, search, filters. Follow AGENTS.md. Review Stage 3 first.

Build (PROJECT_SPEC.md section 8; ARCHITECTURE.md section 6):
- Final search_opportunities RPC: separate weighted FTS vectors for Uzbek (`simple`), Russian (`russian`) and English (`english`), plus normalized trigram matching; all 12 filters, sorting, stable keyset pagination and facet counts.
- /explore page with search box, filter sidebar (desktop) and bottom sheet (mobile), quick filter chips, active-filter chips, sort menu, infinite scroll, skeleton, empty and error states.
- URL is the single source of truth for filters (shareable). Parser and serializer in src/lib/search with Zod and unit tests.
- OpportunityCard component exactly as DESIGN.md section 6.2.
- Home page: hero search, type shortcuts, closing-soon strip, featured.

Acceptance:
- Acceptance criteria 1, 2 and 8 in PROJECT_SPEC.md section 15 pass.
- Typo test: "scolarship" and "stipendya" still return relevant results.
- Search p95 under 400 ms on the seed data (report your measurement).
```

## Stage 5: Detail page and eligibility

```
Stage 5: Detail page and eligibility. Follow AGENTS.md. Review Stage 4 first.

Build (PROJECT_SPEC.md sections 7 and 10):
- src/lib/eligibility: pure checkEligibility(profile, opportunity) with pass/fail/unknown per criterion and overall status. Distinguish a confirmed absent restriction from an unverified requirement. Test missing DOB, GPA-scale mismatch, age reference date, certificate expiry, language all/any, and fixed/rolling/yearly/unknown deadlines.
- /opportunities/[slug]: key-facts bar, eligibility checklist with progress ring, deadline countdown, description (sanitized markdown), how to apply, documents checklist, Apply button (opens source with rel noopener noreferrer nofollow), save toggle, share, report form (Turnstile + rate limit), similar opportunities, sticky mobile action bar.
- SEO: server rendering, metadata, OpenGraph, JSON-LD, hreflang. View counter with rate limiting.
- "Not eligible" and "expired" states are clear and never look live.

Acceptance:
- Acceptance criterion 3 passes.
- Guests see the page without the personalized checklist and a prompt to sign up.
- Lighthouse mobile SEO 95+ on a detail page (report it).
```

## Stage 6: For You

```
Stage 6: For You personalization. Follow AGENTS.md. Review Stage 5 first.

Build (PROJECT_SPEC.md section 9; ARCHITECTURE.md section 7):
- Scoring config in src/lib/scoring/config.ts with the exact weights from the spec.
- get_for_you RPC: derive identity from auth.uid(); hard gate includes only published/non-held/non-archived, non-expired fixed-deadline listings and excludes dismissed/not_eligible; score + diversity rule + tabs (Best for you, Closing soon, New this week) + stable keyset pagination.
- user_events logging (view, click, save, unsave, apply_click, dismiss) and the behavior-affinity signal. Persist dismissals separately in dismissed_opportunities so cleanup of old events does not make dismissed listings reappear.
- /for-you page: greeting, completeness bar, tabs, cards with match badge and up to 3 "Why this?" chips, "Not interested" action, cold-start feed.
- A test proving the SQL eligibility gate agrees with the TypeScript checkEligibility on shared fixtures.

Acceptance:
- Acceptance criteria 4 and 5 pass.
- Unit tests for scoring on fixtures (field match, funding fit, deadline sweet spot, diversity).
```

## Stage 7: Saved, tracker, saved searches

```
Stage 7: Saved items, tracker, saved searches. Follow AGENTS.md. Review Stage 6 first.

Build (PROJECT_SPEC.md section 10):
- Save/unsave with optimistic UI everywhere (cards, detail), /saved page sortable by deadline.
- /tracker: Kanban (Saved, Preparing, Applied, Interview, Result) with drag and drop plus a "Move to..." menu for accessibility, list view, notes, reminder date. Lazy-load the board.
- Saved searches: "Save this search" from Explore, list/edit/delete in /alerts, alert frequency (instant, daily, weekly).

Acceptance:
- All flows work on a 360px phone and with the keyboard.
- RLS tests confirm users only see their own saved items, dismissed items, tracker entries, searches, settings and in-app notifications.
```

## Stage 8: Notifications and scheduled jobs

```
Stage 8: Notifications and scheduled jobs. Follow AGENTS.md. Review Stage 7 first.

Build (PROJECT_SPEC.md section 11; ARCHITECTURE.md sections 9 and 10):
- NotificationChannel interface and EmailChannel using Brevo's API. Localized, minimal HTML+text templates in the DESIGN.md palette.
- notification_queue producers with idempotency keys; sender job with batching, bounded retries, concurrency-safe queue claiming and a configurable daily cap below the verified provider quota (reminders have priority). Document residual duplicate-delivery risk if provider acceptance is ambiguous.
- Secured /api/cron/* routes (CRON_SECRET) for: keepalive, archive-expired (fixed deadlines only), deadline-reminders, saved-search-alerts (instant alerts enqueued on publish; hourly catch-up/digests), send-notifications, popularity-refresh, cleanup. Make queue claiming concurrency-safe and idempotent.
- GitHub Actions workflows for each schedule. /api/health. Do not claim UptimeRobot pings keep GitHub schedules active; verify GitHub's current inactivity policy and document a real scheduler fallback or manual recovery procedure.
- In-app notification center backed by a separate owner-scoped notifications table (not the internal queue) and notification settings page. Implement provider-supported one-click unsubscribe headers/tokens plus a visible settings link.
- Unit tests for idempotency, cap logic and reminder scheduling.

Acceptance:
- Acceptance criterion 6 passes (use a dry-run mode and a test inbox).
- Re-running a cron route does not create duplicate queue items or concurrently process the same item; document that exactly-once external email delivery cannot be guaranteed if a provider response is lost.
```

## Stage 9: Admin panel

```
Stage 9: Admin panel. Follow AGENTS.md. Review Stage 8 first.

Build (PROJECT_SPEC.md section 12):
- Role-protected /admin (admin, editor) enforced on the server for every route and action.
- Dashboard: counts, closing soon, needing re-verification, open reports, suggestions waiting, notification queue health.
- Listing CRUD with translation tabs, live preview, draft/publish, verify and feature toggles, duplicate warning.
- CSV import: downloadable template, row-by-row validation with preview of errors, duplicate detection, commit only valid rows.
- Reports queue and suggestions queue with actions. Audit log for every admin action.

Acceptance:
- Acceptance criterion 7 passes with a 100-row sample CSV.
- A non-admin cannot reach any admin page or action (tested).
```

## Stage 10: Hardening

```
Stage 10: SEO, performance, accessibility, security, tests. Follow AGENTS.md. Review Stage 9 first.

Do (ARCHITECTURE.md sections 11 to 15; PROJECT_SPEC.md section 14):
- sitemap.xml and robots.txt (multilingual), OpenGraph images, structured data check.
- Performance pass to reach Lighthouse mobile 90+ on Home, Explore, Detail; first-load JS under about 180 KB per route; fix any layout shift.
- Accessibility pass: keyboard, focus, labels, AA contrast in light and dark, 200% zoom. Fix everything found.
- Security pass: security headers and CSP, rate limits on all listed endpoints, Zod coverage, markdown sanitization, RLS tests for every table, secrets scan.
- Playwright e2e for the four key flows in ARCHITECTURE.md section 15. Add Sentry and PostHog (privacy-friendly) with env-based switches.
- Remove or protect /dev/design. Verify the product-defined palette/UI has no green; do not recolor official source-provided organization logos.

Acceptance:
- Report the Lighthouse numbers, the list of issues found and fixed, and anything intentionally left.
- All acceptance criteria in PROJECT_SPEC.md section 15 pass.
```

## Stage 11: Deployment

```
Stage 11: Deployment. Follow AGENTS.md. Review Stage 10 first.

Write and verify (ARCHITECTURE.md sections 3, 17, 18 and 19):
- docs/DEPLOY.md: step-by-step, beginner-friendly, in simple Uzbek: Supabase project, running migrations, first admin, selected email provider, Upstash, Turnstile, optional Sentry/PostHog, environment variables on the host, domain via Cloudflare DNS, GitHub Actions secret/variable settings, uptime monitor.
- Deploy to a host whose current terms permit the intended testing/use. Verify commercial-use terms before monetization; Cloudflare Workers (OpenNext) and Netlify are candidates, not assumed guarantees. Test a real deployment on the selected target and record actual limits; a local build alone is not proof of compatibility.
- A final launch checklist: RLS test, Lighthouse with device/network noted, i18n check, test email/unsubscribe, sitemap submitted to Google Search Console, demo data removed or clearly labeled, backups/restore note based on the current Supabase plan (do not assume backup availability; test an export and restore procedure).

Acceptance:
- A person who has never deployed can follow docs/DEPLOY.md and get a live site.
- The launch checklist is complete and each item is marked pass or open.
```

---

## Fix prompt (when something breaks)

```
Something is broken. Follow AGENTS.md section 6.

What I did: <what you clicked or ran>
What I expected: <expected result>
What happened: <error text or screenshot description>

Explain the cause in one simple Uzbek sentence, give the smallest fix, and tell me how to confirm it works. Do not change unrelated code.
```

## Review prompt (every 2 to 3 stages)

```
Do a full review of the project so far against PROJECT_SPEC.md, ARCHITECTURE.md, DESIGN.md and AGENTS.md. Check: missing features, bugs, security (RLS, foreign keys, authorization, secrets, validation), eligibility/deadline edge cases, search language behavior, notification queue concurrency/idempotency, accessibility, mobile layout at 360px, performance, i18n key gaps, design-palette violations, dead code, hosting terms and free-tier limit risks. Fix what you can now. Then give me a short Uzbek report: fixed, still open (with priority), and the single best next action.
```

## Change request prompt

```
I want to change the product: <describe in one or two sentences>.
First tell me which sections of PROJECT_SPEC.md, ARCHITECTURE.md and DESIGN.md are affected and update them, add a line to the Decisions log, and only then change the code. Keep the current stage protocol.
```


---

## Stage 12: AI Assistant & Agent

```
Stage 12: AI Assistant & Agent. Follow AGENTS.md strictly. Review Stage 11 and the entire existing project before making changes.

IMPORTANT:
This is an extension of the existing TopImkon platform, not a separate application.
Do not rebuild, replace, or unnecessarily refactor existing features.
Preserve all completed stages and their established architecture, design system, database conventions, localization, security rules and coding standards.

Before implementation:
1. Read PROJECT_SPEC.md, ARCHITECTURE.md, DESIGN.md, AGENTS.md and the completed STAGE_PROMPTS.md.
2. Identify the exact existing database tables, RPCs, services, authentication flow, profile structure, opportunity data and notification system that the AI should integrate with.
3. Identify conflicts between the current specification and the AI feature.
4. Update relevant documentation first if implementation reveals a genuine undocumented decision. Do not silently change established requirements.
5. Keep Stages 1–11 intact. Do not implement a separate application or duplicate existing domain logic.

### 1. Product goal
Build a multilingual AI assistant integrated into TopImkon for guests and authenticated users.
Guests can ask public platform questions and discover published opportunities. Authenticated users can additionally receive profile-aware recommendations and use authorized personal workflow tools.
Support Uzbek, Russian and English.

### 2. Provider architecture
**Provider choice is deliberately postponed and is not part of this implementation task. Do not choose or integrate DeepSeek, OpenRouter, NVIDIA or another vendor/model without explicit owner approval.**
- Build a provider-independent, server-only adapter contract for text generation, streaming and optional tool calling.
- Use a clearly labelled development/test stub to verify the contract and UI while no provider is approved. Never return stub responses as if they were real AI output in production.
- Keep production AI generation disabled with a localized unavailable state until an approved provider/model and credentials are configured. This must not block the rest of Stage 12 or break non-AI features.
- Configure provider/model identifiers, primary/fallback models, timeouts and token limits through environment variables.
- Declare model capabilities explicitly; do not assume all providers support the same context size, streaming, structured output or tools.
- Use fallback only when the fallback supports the required capability.
- Keep provider-specific code out of business logic. Do not silently add paid-only services.
- Handle timeouts, bounded retries, quota exhaustion and malformed outputs gracefully.

### 3. Retrieval (RAG)
- Supabase/Postgres remains the source of truth.
- Reuse the existing `search_opportunities` RPC for lexical retrieval.
- Add semantic/vector retrieval only after verifying extension availability, provider limits, vector dimension and free-tier cost. Combine lexical and semantic search where useful.
- Keep lexical search as a fallback when embeddings are unavailable.
- Retrieve only published opportunities and explicitly public platform knowledge. Read profile data only for its authenticated owner.
- Reindex listing content on publish/update and invalidate it when unpublished or archived.
- Store embedding model/version and dimension; never mix incompatible vectors.
- Include canonical opportunity IDs, URLs and source metadata in the answer context.
- If evidence is missing or conflicting, say so. Never invent deadlines, amounts, eligibility or application URLs.

### 4. Agent tools
Implement a narrow, typed tool registry with Zod schemas and server-side authorization:
- Search opportunities using existing search services.
- Retrieve opportunity details and similar opportunities.
- Read the current user's minimal allow-listed profile fields.
- Check eligibility by calling the existing deterministic eligibility engine.
- Compare opportunities using actual structured database values.
- Propose and, after confirmation, save/unsave an opportunity.
- Propose and, after confirmation, add/update a tracker entry.
- Propose and, after confirmation, create a reminder through the existing notification system.

The LLM must never execute arbitrary SQL or application code.
Do not expose admin tools, shell, filesystem or unrestricted network tools.
Every mutation requires an explicit confirmation step and a fresh server-side ownership/authorization check at execution time. A model-generated statement that an action succeeded is not proof; report success only after the server confirms it.

### 5. Assistant UI
- Add a dedicated responsive assistant experience using DESIGN.md tokens and existing components.
- Provide a discoverable entry point without breaking the five primary mobile tabs.
- Include conversation history for authenticated users, restricted guest sessions, new conversation and delete-history controls.
- Support streaming, stop/retry, empty/loading/error/provider-unavailable/usage-limit states.
- Render source-linked opportunity cards using existing card conventions.
- Show clear Confirm/Cancel controls for user-data mutations.
- Localize every UI string in Uzbek, Russian and English.
- Verify at 360px mobile width, desktop, keyboard-only and light/dark themes.

### 6. Conversation, privacy and security
- Persist authenticated conversations/messages with RLS and strict owner-only access.
- Guest sessions must not access authenticated conversation tables.
- Provide conversation deletion.
- Bound context; summarize older history only as untrusted conversational context, never as verified platform facts.
- Keep secrets server-side; validate request bodies and tool arguments with Zod.
- Apply per-IP guest and per-user rate/usage limits.
- Treat retrieved content and user documents as untrusted; defend against prompt injection through both prompt boundaries and code-level permissions.
- Never log full private conversations or uploaded document contents by default.
- Personalized answers must never be publicly cached.

### 7. Cost and reliability
- Re-check provider free-tier terms and quotas before enabling production usage.
- Limit message size, retrieved records, context, output tokens and daily guest/user usage.
- Track provider/model, latency, token counts when available and status without collecting unnecessary personal data.
- Cache only safe non-personal retrieval results with invalidation.
- AI failure must not break search, eligibility, saving or other non-AI platform features.

### 8. Tests
Add tests for:
- Provider routing, capability checks and fallback.
- Retrieval relevance, source attribution and lexical fallback.
- Tool schemas, authorization, ownership and confirmation gates.
- Conversation RLS and deletion.
- Guest isolation and authenticated personalization.
- Prompt injection and untrusted retrieved content.
- Agreement with deterministic eligibility results.
- Search, compare, save, tracker update and reminder flows.
- Uzbek/Russian/English UI keys.

### 9. Documentation and configuration
- Update README.md with beginner-friendly provider setup and troubleshooting.
- Update .env.example with server-only AI variables; no real secrets.
- Document provider switching, quotas, fallback and embedding dimension/version handling.
- Add numbered Supabase migrations only; never edit applied migrations.
- Update deployment instructions if new configuration is required.

### Acceptance
1. With an approved and configured provider, a guest can ask public TopImkon questions and discover published opportunities. Without one, production shows the localized provider-unavailable state; development tests may use the clearly labelled stub.
2. With an approved and configured provider, an authenticated user receives recommendations using only their own permitted profile data. Without one, production AI generation remains disabled; do not simulate real answers.
3. Search and details use existing platform services and real records; provider-independent retrieval/tool paths are tested without claiming that an LLM is connected.
4. Comparisons use actual database values.
5. Eligibility explanations agree with the deterministic engine.
6. Save, tracker and reminder mutations require explicit confirmation.
7. Users cannot access another user's conversations or personal data.
8. Admin operations and unauthorized tools are inaccessible.
9. Uzbek, Russian and English work consistently.
10. Provider failures and quota limits do not crash the application.
11. All relevant tests, typecheck, lint and production build pass.
12. Existing functionality from Stages 1–11 remains intact.

### Final report
Provide a concise Uzbek report:
- What was implemented.
- Configured providers/models and their verified capabilities.
- Database migrations and environment variables.
- Security and authorization measures.
- Tests run and results.
- Known limitations and remaining work.

Never claim an integration, test or deployment succeeded unless it was actually verified.
```
