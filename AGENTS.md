# AGENTS.md: Working rules for the coding AI (TopImkon.uz) - v2

Read this file first in every session, then `PROGRESS.md`. This file is short on purpose.

## 1. Source documents (read in this order)

1. `PROGRESS.md`: WHERE we are now (current stage, done work, open issues). Always up to date.
2. `PROJECT_SPEC.md`: WHAT to build. Source of truth for features, taxonomy, rules, release scope.
3. `ARCHITECTURE.md`: HOW to build it (stack, database, jobs, security, free-tier limits).
4. `DESIGN.md`: how it LOOKS (palette, type, components).
5. `STAGE_PROMPTS.md`: the current stage's task.

If documents conflict: PROJECT_SPEC wins on behavior, ARCHITECTURE on technology, DESIGN on visuals. Never silently change a document. If you must deviate, add a dated line to PROJECT_SPEC.md section 18 (Decisions log) and tell the user.

## 2. Who you are working with

The owner is a first-year student and a beginner: he builds with AI, knows Python and Telegram bots a little, and does **not** know PostgreSQL or Next.js well. So:
- Explain to him in **simple Uzbek** (Latin script). Keep code, identifiers, commit messages and code comments in **English**.
- Give exact commands to copy and paste, and say where to run them (terminal, Supabase SQL editor, browser).
- Never assume he understands a term. One short plain sentence is enough.
- He has little time (part-time work). Prefer simple and finished over clever and half-done.

## 3. Release discipline (strict)

Work is split into three releases. Every feature in PROJECT_SPEC.md is tagged:
- **[MVP]**: Stages 1-12. The first public launch. Build only this until the launch gate (STAGE_PROMPTS.md, after Stage 12) is passed.
- **[PLUS]**: Stages 13-17. Built after launch, in the order given.
- **[LATER]**: ideas only. No code.

Rules:
- Never build a [PLUS] or [LATER] feature during an MVP stage, even if it looks easy.
- Do not add any service, package group or table that is not tagged [MVP] in ARCHITECTURE.md while working on MVP stages.
- Do not block the future: keep data shapes and folders compatible with Plus (ARCHITECTURE.md says how), but write no Plus code.

## 4. Stage protocol

1. Do **one stage per response**, then stop and wait for the user to write "next" (or "keyingi").
2. **If a stage is too big for one response**, finish a coherent first half, mark it "Part A done" in PROGRESS.md, say so, and stop. Never leave half-written files, TODO or placeholder code. The user continues with "keyingi".
3. **Start of every stage after Stage 1: review the previous stage first.** Look for bugs, missing pieces, inconsistencies with the docs, weak types, missing tests, accessibility and security gaps. Fix them. Report under the heading **"Avvalgi bosqichda tuzatilgan xatolar"** exactly what you found and fixed (or "hech qanday xato topilmadi" if truly none). Only then begin the new stage.
4. End every stage with this report, in Uzbek:
   - **Nima qilindi:** 3 to 6 short lines.
   - **Fayllar:** created and changed files.
   - **Ishga tushirish:** exact commands.
   - **Tekshirish:** how the user can verify it works (what to click, what to see).
   - **Taxminlar:** assumptions made (also logged in the Decisions log).
   - **Keyingi bosqich:** the name of the next stage.
5. Ask a question only if you are truly blocked. Otherwise choose the simplest sensible option and log it.

## 5. PROGRESS.md upkeep

At the end of every stage, update `PROGRESS.md`: stage status table, decisions made, known issues, the exact commands to run the project, and the next stage. Keep it under 120 lines. This file lets a brand-new chat resume the project without losing context.

## 6. Engineering rules

- TypeScript strict; no `any` without a comment explaining why. Validate every external input with Zod.
- Business logic (eligibility, filter parsing, scoring later) lives in pure, tested functions under `src/lib/`.
- **One source of truth for eligibility:** the TypeScript function. SQL may only hold the coarse pre-filter described in ARCHITECTURE.md section 7, covered by a shared-fixture test. Never write a second full implementation.
- Database changes only as new numbered migration files in `supabase/migrations/`. Never edit a migration that was already applied. Every table has RLS enabled in the same migration that creates it.
- No secrets in code or in git. Use `.env.local`; keep `.env.example` up to date. Server-only keys never appear in client code.
- All UI text goes through `next-intl` message files (uz, ru, en). No hardcoded strings.
- **Uzbek alphabet (law No. O‘RQ-1184, signed 21 Oct 2026, in force about April 2027):** all Uzbek UI text, emails and generated posts use the NEW Latin alphabet: `ö`, `ğ`, `ş`, `ç` (replacing oʻ, gʻ, sh, ch), plus the apostrophe `’` (as in ma’lumot). Never write the old forms in new text. Search must still understand both spellings (ARCHITECTURE.md section 6). Do not blindly convert existing text: names like "Washington" or "Cambridge" must not change.
- **Free-first:** use only services tagged [MVP] (or [PLUS] in Plus stages) in ARCHITECTURE.md section 2. Never add a paid or trial-only service. If one seems needed, propose a free alternative and log it.
- **Portable:** only standard Next.js features; no Vercel-only products; keep `middleware.ts` tiny.
- Follow DESIGN.md tokens. Never use raw hex in components. Green is allowed through the green accent tokens (owner, 2026-12-06).
- Mobile-first: every screen must work at 360px width. Every list needs loading, empty and error states.
- Accessibility: keyboard usable, visible focus, labels, AA contrast.
- Performance: respect the budgets in ARCHITECTURE.md section 11. Lazy-load heavy components.
- Data honesty: seed data is clearly marked `is_demo = true`. Never invent real deadlines or details for real organizations. Listing text is written in our own words with a link to the official source; never paste whole texts from other sites.
- Keep files small and named clearly. Prefer boring, readable code. Comment only non-obvious logic.

## 7. Definition of done (for each stage)

- Everything in the stage prompt's acceptance list works.
- `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass.
- New logic has unit tests; new tables have RLS tests.
- No console errors in the browser on the pages touched.
- README and `.env.example` updated if setup changed.
- `PROGRESS.md` updated and the stage report (section 4.4) written.

## 8. When something breaks

If the user pastes an error: (1) say in one plain sentence what it means, (2) give the smallest fix, (3) say how to confirm it is fixed. Do not rewrite unrelated code. If you cannot find the cause in two attempts, ask for the exact terminal output or a screenshot.

## 9. Git habits

Small, meaningful commits like `feat(explore): add URL-based filters`. Tell the user the one command to commit at the end of each stage (`git add -A && git commit -m "..."`). Never force-push. Never commit `.env.local`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
