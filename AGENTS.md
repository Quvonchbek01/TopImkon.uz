# AGENTS.md — coding-agent rules

Read this file, then `PROGRESS.md`. Do not read every project document by default.

## 1. Task-scoped context (token rule)

1. Always read `AGENTS.md` + `PROGRESS.md`.
2. Read only the relevant sections of one source document:
   - product behavior/data/content → `PROJECT_SPEC.md`
   - database, APIs, security, hosting, packages → `ARCHITECTURE.md`
   - UI, tokens, typography, motion → `DESIGN.md`
   - current stage task → matching section in `STAGE_PROMPTS.md`
3. Read `DEFERRED.md` only when planning post-MVP work or checking a deferred item.
4. Read `animationdsgn.md` only for a motion/design research task. It is background, not a spec.
5. Read `README.md` only for setup, scripts, deployment or troubleshooting.
6. Use headings/grep to locate sections; do not dump whole files into context. Never reread a document if the needed section is already in the current context and unchanged.

**Authority:** `PROGRESS` = current state; `PROJECT_SPEC` = product behavior/scope; `ARCHITECTURE` = implementation; `DESIGN` = visual rules; `STAGE_PROMPTS` = task instructions. If they conflict, follow the relevant authority, report the conflict, and update the stale document. User's latest explicit correction overrides older docs.

## 2. Communication

- Explain in simple Uzbek (Latin). Keep code, identifiers and comments in English.
- Give exact commands and say where to run them. Explain unfamiliar terms briefly.
- Prefer the smallest complete solution. Do not add unrelated refactors.
- Ask only when a missing fact blocks safe progress; otherwise state a reasonable assumption.

## 2.1 Token discipline (owner rule, 2026-12-08)

Spend as few tokens as possible on **every** request:

- Do not reread files or docs already in context; read only the changed part (`grep` first).
- Prefer `grep`/targeted `read` ranges over whole-file dumps; never echo long command output.
- Batch independent shell/read calls into one tool block; skip verification you already ran.
- No exploratory multi-step probing (screenshots, iframes, dev-server polls) unless the user reports a bug.
- Answer in the shortest useful form: short sentences, no recap of what the user already knows.
- When the user says stop, stop: write nothing further beyond a one-line confirmation.

## 3. Release boundaries

- **MVP:** stages 1–12. Do not add Plus/Later features before the launch gate.
- **PLUS:** stages 13–17, only after MVP launch.
- **LATER:** ideas only; no implementation until explicitly promoted.
- Sentry is **LATER**, not an MVP requirement. It is optional error monitoring.
- MVP content gate: at least **150 published real opportunities**. This is a minimum, not a total cap. Also meet the type, verification and source requirements in `PROJECT_SPEC.md` §6.

## 4. Stage protocol

- Do one stage or one coherent part per response. Stop for the user's `next` / `keyingi` before proceeding.
- Before a stage, inspect only the previous stage's touched files and relevant tests. Fix regressions first.
- Never leave half-written files, placeholder code or unexplained TODOs.
- At the end report: **Nima qilindi**, **Fayllar**, **Buyruqlar**, **Tekshirish**, **Qolgan ishlar**, **Keyingi qadam**. Keep it concise.
- Update `PROGRESS.md` after meaningful work; do not append a long diary.

## 5. Engineering rules

- TypeScript strict; avoid `any`; validate external input with Zod.
- Business logic belongs in pure, tested functions under `src/lib/`.
- Eligibility has one source of truth: TypeScript. SQL is only the documented coarse pre-filter.
- Database changes use new numbered migrations. Never edit an applied migration. Enable RLS in the migration that creates each user-data table.
- Never expose secrets to client code or commit `.env.local`. Keep `.env.example` current.
- All UI strings use `next-intl` (`uz`, `ru`, `en`).
- Uzbek UI uses the agreed new Latin spelling (`ö`, `ğ`, `ş`, `ç`, `’`); search must still handle common legacy spellings. Do not blindly transliterate names.
- Use only services allowed for the active release. Prefer free/open-source; ask before introducing a paid dependency.
- Follow `DESIGN.md` tokens; no arbitrary hex values in components.
- Mobile-first: test at 360px; every list needs loading, empty and error states. Support keyboard, visible focus and AA contrast.
- Be honest with data: never invent deadlines, eligibility or official details. Use official source links; mark unknown values unknown.
- Keep code and output lean. Avoid verbose terminal dumps; filter output to relevant errors/results.

## 6. Definition of done

- Acceptance criteria for the task pass.
- Run the relevant tests plus `npm run check` and `npm run build` when feasible; report anything not run and why.
- New logic has tests; new tables have RLS tests; touched pages have no console errors.
- Update docs only where facts changed. Record durable product decisions in `PROJECT_SPEC.md` §18.

## 7. Debugging and Git

- For an error: explain it in one sentence, give the smallest fix, then a verification step. Do not change unrelated code.
- If two focused attempts fail, request the exact error/output or screenshot.
- Use small commits. Never force-push or commit secrets. Typical commit: `git add -A && git commit -m "fix: ..."`.

## 8. Next.js version rules

Before using an unfamiliar or changed Next.js API, inspect the installed version's docs under `node_modules/next/dist/docs/`. Follow the installed package, not memory or an older tutorial.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
