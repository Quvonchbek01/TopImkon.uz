# TopImkon.uz: Product Specification (v1)

> This file is the single source of truth for WHAT we build. Architecture lives in ARCHITECTURE.md, visuals in DESIGN.md, AI working rules in AGENTS.md. If something here is ambiguous, choose the simplest sensible option, write it into section 18 ("Decisions log"), and continue.

---

## 1. Vision and principles

**Mission:** help students and young professionals from Uzbekistan find the few opportunities that truly fit them, out of thousands, in seconds.

**Product principles**
1. **Filtering first.** Every design decision is judged by: does it help the user reach a relevant opportunity faster?
2. **Everything is personal.** Eligibility, ranking, deadlines, saved items and alerts all depend on the user's own profile.
3. **Trust.** Every listing shows its source, a verified badge (if verified), and "last checked" date. Expired or reported-wrong listings must never look live.
4. **Mobile and low bandwidth first.** Most users are on phones. Fast, light pages.
5. **Three languages from day one:** Uzbek (Latin, default), Russian, English.

---

## 2. Users

| Persona | Needs |
|---|---|
| **Undergrad student** (age 17-23) | Internships, summer schools, exchange, competitions, bachelor scholarships abroad |
| **Master's/PhD applicant** (age 21-35) | Fully funded master/PhD scholarships, fellowships, research programs |
| **Early-career** (age 21-30) | Fellowships, entry-level jobs, grants, courses |
| **Curator/Admin** | Add, verify, import, update and archive listings quickly |

Visitors can browse and search without an account. An account unlocks personalization (For You), saving, tracker, alerts.

---

## 3. Scope

**MVP (build now):** public browsing, search, advanced filters, listing detail, accounts, onboarding, For You feed, eligibility checker, saved items, application tracker, saved searches with email alerts, deadline reminders, admin panel with CSV import, 3 languages, SEO.

**Later (do NOT build now, but do not block):** Telegram bot and channel alerts, automatic scrapers/RSS ingestion, organization accounts, user-submitted listings with moderation (a simple "Suggest an opportunity" form is in MVP), mobile app, full AI-generated application documents, payments.

---

## 4. Taxonomy (use these exact values as enums/lookup tables)

**4.1 Opportunity types**
`internship`, `summer_school`, `scholarship_bachelor`, `scholarship_master`, `scholarship_phd`, `exchange`, `fellowship`, `research_program`, `grant`, `competition`, `conference`, `volunteering`, `job_entry`, `course`

**4.2 Education levels (who can apply)**
`high_school`, `bachelor`, `master`, `phd`, `graduate_early_career`
A listing can accept several levels. A user has exactly one current level.

**4.3 Funding type**
`fully_funded` (tuition + living + travel or equivalent), `partially_funded`, `stipend_paid` (paid role), `unfunded`, `unknown`

**4.4 Fields of study (multi-select)**
`computer_science_it`, `engineering`, `business_economics`, `finance`, `law`, `medicine_health`, `natural_sciences`, `math_statistics`, `social_sciences`, `humanities_languages`, `arts_design`, `education`, `agriculture_environment`, `architecture_urban`, `journalism_media`, `public_policy_ir`, `energy_climate`, `any_field`

**4.5 Language requirement**
Stored as structured rows: `{ test, min_score }`, plus a listing-level mode: `all` (every listed requirement must be met) or `any` (at least one listed requirement must be met). An explicitly confirmed `none` means no language test is required; an empty or incomplete record must not silently mean `none`. A user's `none` value is not a certificate and cannot satisfy a scored test requirement.
Tests: `ielts`, `toefl_ibt`, `duolingo`, `cefr` (A1-C2), `testdaf`, `topik`, `jlpt`, `hsk`, `torfl`, `none`. `none` cannot be combined with scored tests.
Users store certificates with score and optional expiry date. If the certificate's validity at the relevant application date cannot be established, the criterion is `unknown`, not `pass`.

**4.6 Location**
Country (ISO 3166-1 alpha-2) + optional city + `is_remote` boolean + optional `is_hybrid`. Group countries into regions for filtering: `europe`, `north_america`, `east_asia`, `south_east_asia`, `central_asia`, `middle_east`, `africa`, `oceania`, `latin_america`, `online`.

**4.7 Deadline type**
`fixed` (exact `deadline_date` known), `rolling` (applications accepted continuously; no fixed date), `yearly_recurring` (recurs annually; `deadline_month` may be known but the current cycle's exact date is not confirmed), `unknown`. Only `fixed` may have `deadline_date`. A yearly recurring month is informational and must not be displayed as an exact deadline.

**4.8 Listing status**
`draft` -> `published` -> `archived` (automatic only for `fixed` deadlines, once seven full calendar days have elapsed after the deadline). Also `reported_hold` (temporarily hidden after a configurable moderation threshold is reached). `reported_hold` is not public and is never auto-published; an admin/editor must review and explicitly restore or archive it.

---

## 5. Data model (functional requirements; exact SQL goes in ARCHITECTURE.md)

**Opportunity fields:** slug, type, organization (required name; logo and website optional), translations (title, short_summary, `description_md` / description Markdown, benefits, how_to_apply) per locale (at least one non-empty title required; other locales optional with fallback order in section 13), country, city, `is_remote`, `is_hybrid`, funding_type, funding_details, stipend_amount, currency, deadline_type, deadline_date, optional deadline_month for yearly recurring listings, start_date, duration_months, education_levels[], fields_of_study[], nationality_rule (`open_to_all` | `only_listed` | `excluded_listed` | `unknown`) + country list, min_gpa and its scale (optional), age_min/age_max (optional), age_reference (`application_deadline` | `program_start` | `specified_date` | `unknown`) and optional age_reference_date, language_requirements[] plus all/any mode, required_documents[] (fixed list: cv, motivation_letter, recommendation_letters, transcript, passport, language_certificate, portfolio, research_proposal, other), explicit per-criterion requirement knowledge (`known` or `unknown`) for `education`, `nationality`, `language`, `gpa`, `age` and `field_of_study`, so an absent restriction can be distinguished from an unverified requirement. `known` plus an empty/no-restriction value means no restriction; missing/`unknown` knowledge means the requirement is unverified, application_url (required), source_url (required), is_verified, last_verified_at, is_featured, status, views_count, saves_count, created_by, timestamps. `uzbekistan_eligible` is derived at query time from nationality_rule and its country list; do not store a separately editable copy.

**User profile fields:** `full_name`, `avatar_url`, `date_of_birth` (optional), citizenship (suggest UZ during onboarding but store only after user confirmation), education_level, university, `fields_of_study[]`, gpa (optional, scale: 4.0 / 5.0 / 100), graduation_year, `language_certificates[]`, `interested_types[]`, `interested_countries[]`, `interested_regions[]`, funding_need (`must_be_fully_funded` | `partial_ok` | `any`), preferred_locale, theme, onboarding_completed_at. Do not infer citizenship or age from location or other profile fields.

**User-owned data:** saved_opportunities, dismissed_opportunities, tracker entries, saved searches, notification settings, owner-scoped in-app notifications, events (view, click, save, unsave, dismiss, apply_click), reports.

---

## 6. Data sourcing (how listings get into the system)

1. **Admin manual entry** through a clean form.
2. **CSV bulk import** with a downloadable template, row-by-row validation, preview of errors before commit, and duplicate detection.
3. **"Suggest an opportunity" form** for users (stored as draft for admin review).
4. Later: scrapers/RSS (not in MVP).

**Duplicate rule:** same organization + normalized title + same deadline year = probable duplicate for fixed-deadline listings. For rolling/yearly/unknown deadlines, use organization + normalized title + known program/start year where available; admin must confirm.
**Freshness rule:** listings older than 90 days without re-verification show a "Check the official site" note. Admin dashboard lists listings closing soon and listings needing re-verification.
**Demo data:** the seed script creates 40 listings marked `is_demo = true`, visibly labeled "Demo" in the UI until deleted. Never invent real deadlines for real organizations.

---

## 7. Eligibility engine

For each (user, opportunity) pair compute a per-criterion result: `pass`, `fail`, or `unknown`.

Criteria: education level, citizenship/nationality, language requirement, GPA, age, field of study, deadline not passed.

Rules
- Distinguish **no restriction** from **unknown requirement**. If an admin has confirmed that a criterion does not apply, it is `pass` / not applicable. If the listing's requirement is not verified or the listing data is incomplete, it is `unknown`.
- Missing user data gives `unknown`, never `fail`.
- A known requirement that the user demonstrably does not meet gives `fail`.
- Do not compare GPA values across different scales unless a documented, approved conversion is available; otherwise return `unknown`.
- Evaluate age only against the listing's explicitly specified reference date. If the reference date or the user's date of birth is missing, return `unknown`.
- For `fixed` deadlines, the application remains open through the entire `deadline_date` in `Asia/Tashkent`; deadline criterion becomes `fail` only after that local calendar date has ended. `deadline_date` is inclusive. `rolling` is `pass` while the listing is published. `yearly_recurring` and `unknown` are `unknown` unless the current cycle's exact deadline is confirmed.
- For language certificates, check the required test, score and validity at the relevant date. If validity cannot be established, return `unknown`. Apply the listing's `all` / `any` mode exactly.
- Overall status: `eligible` (all applicable criteria pass), `likely` (no fail, at least one unknown), `not_eligible` (at least one fail). If every criterion is explicitly not applicable, treat the user as eligible but show that no specific requirements were provided.
- Show it on the detail page as a checklist: "You meet 5 of 6 known requirements"; count only known, applicable requirements in the numerator/denominator and display unknown criteria separately. Explain failing/unknown items and link to complete the profile.
- Implement as a pure, unit-tested function used both by the feed and the detail page.

---

## 8. Search and filters (the core feature)

**Search:** one search box (header + Explore). Typo-tolerant, multilingual (uz/ru/en), searches title, organization, summary, country, fields. Results update as the user types (debounced).

**Filters (all combinable):**
1. Type (multi)
2. Education level (multi)
3. Field of study (multi)
4. Country / region (multi, with search inside the list)
5. Funding type (multi)
6. Deadline: this week / this month / next 3 months / custom range / rolling / include expired (off by default). Date ranges apply only to exact fixed deadlines. The explicit expired option may show expired fixed-deadline listings only during the seven-day pre-archive grace period; archived and `reported_hold` listings remain hidden.
7. Duration (range)
8. Language requirement: "I have IELTS X" style, or "no language test needed"
9. Remote / hybrid / onsite
10. **"Only what I am eligible for"** toggle (logged-in users with profile; includes only `eligible`, not `likely`/`unknown`)
11. Verified only
12. Hide what I already saved / dismissed (toggle)

**Behavior requirements**
- Filter and sort state lives in the URL query string; refreshing or sharing the link gives the same results.
- Faceted counts next to each option, reflecting the other active filters.
- Active filters shown as removable chips; one-tap "Clear all".
- Sort: Best match (default for logged-in) / Deadline soonest / Newest / Most saved. `Deadline soonest` orders exact fixed deadlines first; rolling/yearly/unknown dates are grouped after exact dates and never assigned a fabricated date.
- **Mobile:** filters open as a bottom sheet with a sticky "Show N results" button.
- Empty state suggests which filter to relax.
- "Save this search" (logged-in) with alert frequency: instant / daily / weekly.

---

## 9. For You feed (personalization)

**Step 1, hard gate:** include only `published` listings; exclude `reported_hold`, archived, expired fixed-deadline listings, dismissed listings and `not_eligible` results. Keep `unknown` eligibility results with a "Check requirements" badge (score x 0.85). `rolling` listings are not expired by date; yearly-recurring and unknown deadlines are not treated as exact dates.

**Step 2, score 0-100** (weights live in one config file so they can be tuned). For a fixed deadline, use 0 points under 3 days or over 180 days, 10 points from 10 through 45 days, linear ramp from 0 to 10 between days 3 and 10, and linear taper from 10 to 0 between days 45 and 180. For rolling/yearly-recurring/unknown deadlines without an exact current-cycle date, use a neutral 5/10 deadline contribution rather than treating the listing as expired. For popularity, use the percentile rank of 30-day saves within the eligible candidate set multiplied by 5. Apply the unknown-eligibility multiplier (0.85) after the base score.

| Signal | Max points |
|---|---|
| Field of study overlap with profile | 25 |
| Type matches interested_types | 20 |
| Country/region matches interests | 15 |
| Funding fits funding_need | 10 |
| Behavior affinity (last 90 days: save +3, apply_click +4, click +1, dismiss -5; aggregate relevant events across matching type/org/field, then clamp the final contribution to 0–10) | 10 |
| Deadline sweet spot (peak 10-45 days away; low if under 3 days or over 180) | 10 |
| Freshness (added in last 14 days) | 5 |
| Popularity (saves in last 30 days, normalized against the current eligible result set; no raw lifetime count) | 5 |

**Presentation:** match percentage (the final 0–100 score, not a probability of acceptance), up to 3 "Why this?" chips (e.g. "Matches your field", "Fully funded", "Closes in 9 days"), a "Not interested" action (removes item and trains the feed), diversity rule (no more than 3 consecutive items of the same type or organization).

**Cold start:** if the profile is incomplete, score only available, confirmed onboarding/profile signals plus popularity and freshness; normalize the available signal weights to 100 for ordering, and label the result as a relevance score rather than a probability. Do not treat missing profile data as a mismatch. Show a "Complete profile to improve recommendations" bar.

**Tabs on the For You page:** `Best for you` / `Closing soon` (eligible, published fixed-deadline listings closing within the next 14 days) / `New this week` (published in the last seven calendar days).

---

## 10. Screens and routes (all under `/[locale]/`)

| Route | Purpose and key content |
|---|---|
| `/` | Hero with search, quick type shortcuts, For You preview (logged-in) or "How it works" (guest), closing-soon strip, featured, stats |
| `/explore` | Search + filters + results (section 8) |
| `/opportunities/[slug]` | Detail: title, organization, key facts bar (deadline countdown, funding, location, level), eligibility checklist, description, how to apply, documents checklist, Apply button (opens `application_url`), save, add to tracker, share, report, similar opportunities. JSON-LD for SEO |
| `/for-you` | Personalized feed (section 9) |
| `/saved` | Saved opportunities, sortable by deadline |
| `/tracker` | Application tracker: Kanban (Saved, Preparing, Applied, Interview, Result) + list view; notes and reminder date per card |
| `/alerts` | Saved searches and notification settings |
| `/profile` | Edit profile, certificates, interests; completeness bar; language/theme; export/delete account |
| `/onboarding` | Wizard, max 4 short steps, skippable: (1) level and university, (2) field and GPA (optional), (3) languages and certificates, (4) interests: types, countries, funding need |
| `/auth/login`, `/auth/signup`, `/auth/reset` | Email + Google |
| `/suggest` | "Suggest an opportunity" form |
| `/about`, `/privacy`, `/terms`, `/contact` | Static pages |
| `/admin/*` | Admin panel (section 12) |

Every list and page needs: loading skeleton, empty state, error state. The Tracker must also be reachable on mobile from the Profile/account menu; it does not require a sixth bottom tab.

---

## 11. Notifications

- **Deadline reminders** for saved/tracked items: 7, 3 and 1 calendar days before a fixed deadline (user can change). Also send a reminder on a user's explicit tracker `reminder_date`. Do not schedule exact-date deadline reminders for rolling, yearly-recurring or unknown deadlines unless a current-cycle date is confirmed. Deduplicate reminders when an item is both saved and tracked.
- **Saved-search alerts:** new matching listings, at chosen frequency. `instant` is queued immediately and sent on the next sender run; the UI must communicate the actual delivery window, not promise instant delivery.
- **Channels (MVP):** in-app notification center + email. Notification code must use a channel interface so Telegram can be added later.
- Keep the internal delivery queue separate from the user-facing in-app notification records; never expose queue payloads or delivery metadata directly to clients.
- Every email has a standards-compliant one-click unsubscribe mechanism where supported by the provider, plus a visible settings link; respect per-type settings. Use an idempotency key per user+listing/search+type+scheduled occurrence. Exactly-once delivery cannot be guaranteed if a provider accepts a message but its response is lost; document this residual risk.

---

## 12. Admin panel

Role-protected (`admin`, `editor`). Editors may manage listings, reports and suggestions; only admins may manage admin roles and security-sensitive configuration. Enforce this permission matrix on the server, not only in the UI.
- Dashboard: counts, listings closing soon, needing re-verification, open reports, suggestions waiting.
- Listing CRUD with live preview, translation tabs, draft/publish, verify toggle (sets last_verified_at), feature toggle, duplicate warning.
- CSV import (section 6).
- Reports queue (user reports: expired, wrong info, scam) with actions: dismiss, hide, archive.
- Suggestions queue: convert to draft listing or reject.
- Audit log of admin actions.

---

## 13. Localization rules

- All UI text via translation files; no hardcoded strings.
- Uzbek is Latin script by default. Dates, numbers and relative time ("9 kun qoldi") localized.
- Listing content fallback order: user locale -> English -> any available.
- URLs are locale-prefixed; `hreflang` tags on public pages.

---

## 14. Non-functional requirements

- **Performance:** mobile LCP under 2.5 s on 4G, search response p95 under 400 ms, Lighthouse mobile 90+.
- **SEO:** server-rendered public pages, sitemap, robots, OpenGraph images, JSON-LD.
- **Security:** row-level security on every table, input validation, rate limiting on auth/search/report/suggest, no secrets in the client, admin routes server-protected.
- **Privacy:** export and delete my data; analytics must be privacy-friendly; no selling data.
- **Accessibility:** keyboard navigable, visible focus, labels, AA contrast.
- **Reliability:** error boundaries, graceful fallbacks, no unhandled promise rejections.

---

## 15. Acceptance criteria (examples; extend per stage)

1. A guest can find a "fully funded master scholarship in Europe closing within 3 months" using filters in under 5 taps on a 360px phone.
2. Sharing an Explore URL reproduces the same filters and results.
3. A user who is not eligible for a listing sees exactly which requirement fails.
4. Changing the profile's field of study changes the For You order on the next load.
5. Dismissing a listing removes it from For You immediately and keeps it out in the future.
6. A deadline reminder email is sent once per user per listing per interval.
7. An admin imports a 100-row CSV, sees row errors, fixes them, and commits only valid rows.
8. Expired fixed-deadline listings, archived listings and `reported_hold` listings never appear in Explore or For You by default. The Explore `include expired` option may show expired fixed-deadline listings only during the seven-day pre-archive grace period, clearly marked Closed; archived and `reported_hold` listings remain hidden. Rolling listings are not expired merely because `deadline_date` is null.

---

## 16. Out of scope for MVP

Scrapers, Telegram bot, payments, organization self-service accounts, mobile app, full AI-generated essays/CVs or fabricated application materials, comments/community features. The AI assistant is a post-MVP extension defined in Stage 12, not a requirement for the original MVP launch. Stage 12 adds opportunity discovery, evidence-based explanations, comparison and confirmed workflow actions; limited feedback on user-provided application materials is allowed, but the assistant must not claim to guarantee admission or funding.

---

## 17. Glossary

**Eligible:** user meets all known requirements. **Likely:** nothing fails but some data is unknown. **Facet count:** number of results an option would give given the other active filters. **Rolling deadline:** applications accepted until places are filled.

---

## 18. Decisions log

- 2026-11-24 — Add Stage 12 AI Assistant & Agent as an extension after the original 11 stages. Reason: provide conversational discovery and controlled workflow actions without replacing deterministic search, eligibility, scoring, RLS or existing platform services.
- 2026-11-24 — AI answers about TopImkon opportunities must be grounded in published database records and show source links; unknown or missing facts must remain unknown. Reason: protect users from fabricated deadlines and eligibility claims.
- 2026-11-24 — AI may execute user-owned actions (save, tracker update, reminder creation) only after explicit confirmation and server-side authorization. Reason: prevent unintended changes and keep the model outside the permission boundary.
- 2026-11-24 — Full AI-generated essays/CVs remain out of scope; structured guidance, checklists and feedback on user-provided drafts are allowed. Reason: keep the assistant useful without presenting generated application claims as verified or guaranteeing outcomes.
- 2026-11-24 — Eligibility distinguishes a confirmed absence of a restriction from an unverified/missing requirement; deadline, age, GPA-scale and certificate-validity edge cases return `unknown` when evidence is insufficient. Reason: avoid false eligibility claims.
- 2026-11-24 — Only fixed deadlines are auto-archived; rolling, yearly-recurring and unknown deadlines are not treated as expired without a confirmed current-cycle date. Reason: prevent valid opportunities from disappearing.
- 2026-11-24 — User citizenship is suggested but must be explicitly confirmed; Uzbekistan eligibility is derived from nationality rules rather than stored as an independently editable flag. Reason: prevent incorrect personalization.

(The coding agent appends only genuine new decisions here, with date, decision and reason. It must not invent or silently change product requirements.)

## 19. AI assistant and agent (Stage 12)

### Goal and availability
Build the multilingual assistant experience (Uzbek Latin, Russian and English) for guests and signed-in users. Once an approved provider is configured, guests can ask general platform questions and discover public published opportunities; signed-in users can additionally receive profile-aware recommendations and use authorized personal workflow tools. Until then, production must show a localized unavailable state rather than simulated AI answers.

### Supported capabilities
- Search published opportunities using the existing search service and filters.
- Retrieve opportunity details and link to their canonical detail pages.
- Explain requirements using source-backed listing data.
- Check eligibility only through the existing deterministic eligibility engine.
- Compare opportunities using actual structured database fields.
- For authenticated users, use permitted profile fields to personalize recommendations.
- With explicit confirmation, save/unsave opportunities, add/update tracker entries and create reminders through existing services.
- Explain application steps, organize document checklists and give feedback on text the user supplies. Do not generate fabricated credentials, references or achievements, and do not promise acceptance or funding.

### Trust and safety rules
- Published database records are the source of truth for TopImkon-specific facts.
- Show source links for opportunity-specific claims where possible.
- Never invent or infer missing deadlines, funding amounts, nationality rules, language scores or application URLs.
- If retrieved evidence is missing, stale or conflicting, state the limitation and direct the user to the official source.
- The deterministic eligibility engine and existing For You scoring remain authoritative; an LLM may explain their outputs but may not replace or override them.
- AI output is advisory and does not constitute an application decision by an organization.
- Tool calls must be authorized server-side. Model instructions are never an authorization mechanism.
- Never expose private profile, tracker, saved-item or conversation data to guests or other users.

### Provider decision (deferred)
- No AI provider or model is selected by this specification. DeepSeek, OpenRouter, NVIDIA and other vendors are examples only, not requirements or approvals.
- Provider/model selection will be made separately by the project owner after checking current pricing, free-tier quotas, privacy terms, context limits, tool/structured-output support and reliability.
- Stage 12 must deliver the provider-neutral server-side interface and test coverage without requiring that decision. A development/test stub may be used internally; it must never masquerade as real AI in production.
- Until a provider is approved and configured, production AI generation remains disabled with a clear localized message; the rest of TopImkon remains usable.

### Conversation and privacy
- Persist conversation history only for authenticated users, with strict per-user ownership and RLS.
- Guest sessions must be short-lived and must not expose account data.
- Provide a way to delete a user's stored conversations.
- Keep prompts, logs and analytics free of unnecessary personal data and uploaded document contents.
- Bound conversation history and apply usage limits to prevent runaway cost.

### Explicit exclusions
- No autonomous actions without user confirmation.
- No admin actions through the public assistant.
- No arbitrary SQL, shell, filesystem or unrestricted network tools.
- No full AI-generated essays/CVs or claims that AI-generated material guarantees success.
- No training or cross-user personalization using private conversations.
