# AGENTS.md: Working rules for the coding AI (TopImkon.uz)

Read this file first in every session. It is short on purpose.

## 1. Source documents (read in this order)

1. `AGENTS.md`: these working and safety rules.
2. `PROJECT_SPEC.md`: WHAT to build; source of truth for features, taxonomy and behavior.
3. `ARCHITECTURE.md`: HOW to build it (stack, database, jobs and security).
4. `DESIGN.md`: how it LOOKS (palette, typography and components).
5. `STAGE_PROMPTS.md`: the current stage's task.

If documents conflict: PROJECT_SPEC wins on behavior, ARCHITECTURE on technology, DESIGN on visuals. Never silently change a document. If you must deviate, add a dated line to PROJECT_SPEC.md section 18 (Decisions log) and tell the user.

## 2. Who you are working with

The owner is a student and a beginner: he builds with AI, knows Python and Telegram bots a little, and does **not** know PostgreSQL or Next.js well. So:
- Explain to him in **simple Uzbek** (Latin script). Keep code, identifiers, commit messages and code comments in **English**.
- Give exact commands to copy and paste, and say where to run them (terminal, Supabase SQL editor, browser).
- Never assume he understands a term. One short plain sentence is enough.
- He has little time (part-time work). Prefer solutions that are simple and finished over clever and half-done.

## 3. Stage protocol (strict)

1. Do **one stage per response**, then stop and wait for the user to write "next" (or "keyingi").
2. **Start of every stage after Stage 1: review the previous stage first.** Look for bugs, missing pieces, inconsistencies with the docs, weak types, missing tests, accessibility and security gaps. Fix them. Then tell the user, under the heading **"Avvalgi bosqichda tuzatilgan xatolar"**, exactly what you found and fixed (or "hech qanday xato topilmadi" if truly none). Only then begin the new stage.
3. Do not start work that belongs to a later stage. Do not leave "TODO" or placeholder code in finished features.
4. End every stage with this report, in Uzbek:
   - **Nima qilindi:** 3 to 6 short lines.
   - **Fayllar:** created and changed files.
   - **Ishga tushirish:** exact commands.
   - **Tekshirish:** how the user can verify it works (what to click, what to see).
   - **Taxminlar:** assumptions made (also logged in the Decisions log).
   - **Keyingi bosqich:** the name of the next stage.
5. Ask the user a question only if you are truly blocked. Otherwise choose the simplest sensible option and log it.

## 4. Engineering rules

- TypeScript strict; no `any` without a comment explaining why. Validate every external input with Zod.
- Business logic (eligibility, scoring, filter parsing) lives in pure, tested functions under `src/lib/`. The TypeScript eligibility function is the canonical rule implementation; any SQL copy must pass shared parity fixtures.
- Database changes only as new numbered migration files in `supabase/migrations/`. Never edit a migration that was already applied. Every table has RLS enabled in the same migration that creates it.
- No secrets in code or in git. Use `.env.local`; keep `.env.example` up to date. Server-only keys never appear in client code.
- All UI text goes through `next-intl` message files (uz, ru, en). No hardcoded strings. Uzbek Latin content must consistently use the approved characters `oʻ` and `gʻ` (U+02BB) where appropriate; do not rewrite user-entered names or source text automatically.
- **Free-first:** prefer services listed in ARCHITECTURE.md section 2. Do not add a new external service or paid/trial-only service without explicit owner approval. A provider explicitly approved for Stage 12 is the only exception to the initial service list; document its cost, privacy terms, quota and alternatives before enabling it.
- **Portable:** only standard Next.js features; no Vercel-only products; keep `middleware.ts` tiny.
- Follow DESIGN.md semantic tokens. Never use raw hex in components. **No green in the product's own design palette**; preserve source-provided organization logos without recoloring them.
- Mobile-first: every screen must work at 360px width. Every list needs loading, empty and error states.
- Accessibility: keyboard usable, visible focus, labels, AA contrast.
- Performance: respect the budgets in ARCHITECTURE.md section 11. Lazy-load heavy components. Treat targets as measured acceptance goals; report the test device/network and actual results rather than claiming unmeasured compliance.
- Data honesty: seed data is clearly marked `is_demo = true`. Never invent real deadlines or details for real organizations.
- Keep files small and named clearly. Prefer boring, readable code over cleverness. Comment only non-obvious logic.

## 5. Definition of done (for each stage)

- Everything in the stage prompt's acceptance list works.
- `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass.
- New logic has unit tests; new tables have RLS tests.
- No console errors in the browser on the pages touched.
- README and `.env.example` updated if setup changed.
- The stage report required by section 3 is written.

## 6. When something breaks

If the user pastes an error: (1) say in one plain sentence what it means, (2) give the smallest fix, (3) say how to confirm it is fixed. Do not rewrite unrelated code. If you cannot find the cause in two attempts, ask for the exact terminal output or a screenshot.

## 7. Git habits

Make small, meaningful commits with messages like `feat(explore): add URL-based filters`. Tell the user the one command to commit at the end of each stage (`git add -A && git commit -m "..."`). Never force-push.


## 8. AI-specific engineering rules (Stage 12 and later)
- The LLM is never the source of truth, permission system, eligibility engine or ranking engine.
- Reuse existing search, eligibility, scoring, save, tracker and notification services; do not duplicate their business logic.
- All model/provider calls and secrets stay server-side. Validate every request and tool argument with Zod.
- Treat retrieved listing text, web content and user-provided documents as untrusted input. Prompt instructions cannot replace server-side authorization.
- Never expose arbitrary SQL, shell, filesystem, admin CRUD or unrestricted network tools to the assistant.
- Any mutation of user data requires explicit user confirmation and a fresh server-side ownership/authorization check at execution time.
- Opportunity-specific answers must cite or link to real published records. Never fabricate deadlines, eligibility, funding or application URLs.
- Keep guest sessions isolated from authenticated conversation/profile data. Apply RLS to all conversation tables.
- Do not log full private conversations or document contents by default. Track only minimal operational metadata.
- Provider adapters must be replaceable; model capabilities, context limits, timeouts, fallback and quotas must be explicit configuration.
- Do not choose, install or integrate a real AI provider/model unless the project owner has explicitly approved that choice. Provider selection is a separate later decision.
- Until a provider is approved, implement and test the provider-neutral contract with a clearly marked development/test stub. Never present stub output as real AI output in production; keep the assistant disabled with a clear unavailable state when no real provider is configured.
- Embedding dimensions and model versions must match the database schema; retain lexical retrieval as a fallback.
- If an AI provider is unavailable or over quota, fail gracefully and keep non-AI platform features working.
