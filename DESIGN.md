# TopImkon.uz: Design System (v1)

> Companion to PROJECT_SPEC.md and ARCHITECTURE.md. This file defines how TopImkon looks and feels.

---

## 1. Brand direction

**Feeling:** energetic, optimistic, warm, trustworthy, youthful but serious about opportunity. Think "sunrise of a new chapter".
**Brand color: a bright, clean, vivid orange (#FF8A33).** It is lighter and fresher than a deep carrot orange, and deliberately different from the green and blue seen on most competitor platforms.
**Hard rule: no green in the product-defined UI palette**, including success states, charts and illustrations. Success uses teal (see section 2.4). Preserve source-provided organization logos without recoloring them.

Personality words: warm, bold, clear, friendly, fast.
Avoid: corporate grey-blue, neon gradients, stock photos of students, heavy shadows, more than 3 colors in one component.

---

## 2. Color system

Define as CSS variables and map into Tailwind (`theme.extend.colors`). Components never use raw hex values.

### 2.1 Core palette (light mode)

| Token | Hex | Use |
|---|---|---|
| `--orange-500` | `#FF8A33` | Brand, primary buttons (with dark text), highlights, active icons |
| `--orange-600` | `#B84E06` | Hover and pressed for primary, large orange text |
| `--orange-700` | `#A94405` | Orange text on light backgrounds, buttons with white text |
| `--apricot-400` | `#FFB982` | Illustration accents, progress fills, soft emphasis |
| `--peach-100` | `#FFE6D0` | Selected chips, tinted cards, hover rows |
| `--peach-50` | `#FFF3E8` | Subtle section backgrounds |
| `--cream-25` | `#FFFAF4` | **Page background** |
| `--surface` | `#FFFFFF` | Cards, sheets, inputs |
| `--espresso-900` | `#2B1608` | Primary text, dark surfaces |
| `--cocoa-700` | `#5A2E12` | Headings on tinted backgrounds |
| `--brown-500` | `#6B5545` | Secondary text (meets AA on cream) |
| `--sand-200` | `#EBDCCB` | Borders and dividers |
| `--sand-100` | `#F5EBDD` | Disabled backgrounds, skeletons |

### 2.2 Harmonizing colors (what makes orange feel balanced)

| Token | Hex | Use |
|---|---|---|
| `--teal-700` | `#0E5A6B` | **Secondary color**: links, secondary buttons, info, "verified" badge |
| `--teal-500` | `#1B8A9C` | Secondary icons, charts, success state |
| `--teal-100` | `#DDF0F3` | Info backgrounds, success background |
| `--sunflower-400` | `#FFC53D` | "New" badge, highlights, stars, warm accent |
| `--sunflower-100` | `#FFF3CC` | Warning backgrounds |
| `--plum-600` | `#7A3E7A` | Tertiary accent for tags and charts |
| `--plum-100` | `#F3E4F3` | Plum tag background |
| `--berry-600` | `#B91C3B` | Urgent deadline, destructive actions, errors |
| `--berry-100` | `#FDE3E9` | Error backgrounds |

Orange + teal (complementary) + sunflower and plum (analogous/triadic accents) give variety without leaving the warm family.

### 2.3 Usage ratio

About 60% cream/white surfaces, 25% neutrals (espresso, brown, sand), 10% orange, 5% teal/sunflower/plum accents. Orange is for **actions and focus**, not for large flat backgrounds (except the hero band and one CTA section).

### 2.4 Semantic mapping

| Meaning | Foreground | Background |
|---|---|---|
| Primary action | espresso text on `--orange-500` (or white on `--orange-700`) | |
| Secondary action | `--teal-700` | `--teal-100` |
| Success / saved / verified | `--teal-700` | `--teal-100` |
| Info | `--teal-700` | `--teal-100` |
| Warning (deadline 14-30 days) | `#7A5300` | `--sunflower-100` |
| Danger / urgent (deadline under 3 days, errors) | `--berry-600` | `--berry-100` |
| Deadline 3-14 days | `--orange-700` | `--peach-100` |
| Deadline over 30 days | `--brown-500` | `--sand-100` |
| Match percentage badge | espresso | `--sunflower-400` |

### 2.5 Opportunity type colors (tags and icons)

| Type group | Color |
|---|---|
| internship, job_entry | orange (peach-100 bg, orange-700 text) |
| scholarship_* , grant | teal (teal-100 bg, teal-700 text) |
| summer_school, course | sunflower (sunflower-100 bg, `#7A5300` text) |
| exchange, volunteering | plum (plum-100 bg, plum-600 text) |
| research_program, fellowship | espresso tint (sand-100 bg, espresso text) |
| competition, conference | berry tint (berry-100 bg, berry-600 text) |

### 2.6 Dark mode

| Token | Hex |
|---|---|
| background | `#1A100A` |
| surface | `#251912` |
| surface-raised | `#30221A` |
| border | `#4A382C` |
| text | `#FBEFE3` |
| text-secondary | `#C9B3A0` |
| primary | `#FFA05A` (dark text on it: `#2B1608`) |
| teal accent | `#5CC0D0` |
| sunflower | `#FFD36B` |
| berry | `#FF6B88` |

Implement with `prefers-color-scheme` plus a manual toggle (`data-theme="dark"`). The manual user choice takes precedence over the system preference. Lower image/illustration brightness slightly in dark mode.

### 2.7 Contrast rules (WCAG AA)

- Body text 4.5:1 minimum, large text and UI components 3:1.
- Never put white text on `--orange-500`; use espresso text there. White text is allowed on `--orange-600`, `--orange-700` and darker.
- Never use orange text smaller than 18px unless it is `--orange-700` or darker.
- Do not rely on color alone: deadline urgency also shows an icon and text ("Closes in 2 days").

---

## 3. Typography

- **Font:** **Manrope** (variable) for everything. It supports Latin, Latin Extended and Cyrillic. Load through `next/font` (self-hosted).
- **Critical test:** Uzbek Latin uses the characters `oʻ`, `gʻ` (modifier letter turned comma, U+02BB) and `ʼ` (U+02BC). The AI must render a test page with "Oʻzbekiston, gʻoya, maʼlumot, ЎЗБЕКИСТОН, Tashkent" and confirm all glyphs show correctly in the chosen font and weights. If any glyph falls back to another font, switch to a font that has it (for example Onest or Inter) and log the decision.
- Scale (mobile / desktop):

| Style | Size / line height | Weight |
|---|---|---|
| Display | 32/38 / 48/54 | 800 |
| H1 | 26/32 / 36/42 | 800 |
| H2 | 21/28 / 28/34 | 700 |
| H3 | 18/26 / 20/28 | 700 |
| Body | 16/24 | 500 |
| Small | 14/20 | 500 |
| Caption | 12/16 | 600 |

- Numbers (deadlines, amounts) use tabular figures.
- Max line length for descriptions: 70 characters.

---

## 4. Layout, spacing, shape

- 4px base unit; spacing scale 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- Mobile-first. Breakpoints: 360 (base), 640, 768, 1024, 1280. Content max width 1200px; reading width 720px.
- Page padding: 16px mobile, 24px tablet, 32px desktop.
- Radius: inputs/buttons 12px, cards 20px, chips full pill, bottom sheets 24px top corners.
- Shadows: soft and warm-tinted (`rgba(43,22,8,0.06)` y2 blur 8, and `0.10` y8 blur 24 for raised). No harsh black shadows.
- Borders: 1px `--sand-200`.

---

## 5. Navigation and layout patterns

- **Mobile:** sticky top bar (logo, search icon, language switch, avatar) + **bottom tab bar** with 5 items: Home, Explore, For You, Saved, Profile. Active tab: orange icon with peach pill background and label.
- **Desktop:** top navigation with search field centered; For You, Saved and Tracker in the account menu; Explore filters in a left sidebar (280px) beside results.
- **Mobile:** Tracker is reachable from the Profile/account menu; do not add a sixth bottom tab unless the product owner approves a navigation change.
- Respect safe areas on phones; bottom bar height 64px.
- Footer: deep espresso background, cream text, orange hover on links.

---

## 6. Components

### 6.1 Buttons
- **Primary:** orange-500 bg, espresso text, 48px tall (mobile), bold; hover orange-600 with white text; pressed scale 0.98.
- **Secondary:** teal-100 bg, teal-700 text.
- **Outline:** surface bg, sand-200 border, espresso text; hover peach-50.
- **Ghost:** text only, hover peach-50.
- **Destructive:** berry-600 bg, white text.
- Focus ring: 3px `--teal-700` outline with 2px offset; it must maintain at least 3:1 contrast against adjacent orange and cream surfaces.
- Disabled: sand-100 bg, brown-500 text.

### 6.2 Opportunity card (the most important component)
Anatomy top to bottom:
1. Row: organization logo (40px, rounded-xl) + organization name (Small, brown-500) + save (bookmark) icon button on the right.
2. Title (H3, max 2 lines, espresso).
3. Meta row with icons: location (flag/emoji + city or "Online"), funding badge, level.
4. Tags: type tag (color per 2.5), field tag (max 1 shown plus "+2").
5. Footer row: **deadline badge** (urgency colors, icon, "Closes in 9 days") on the left; on For You, **match badge** (sunflower, "92% match") and up to 2 "Why this" chips below.
States: hover lifts 2px with a raised shadow; verified cards show a teal check next to the organization name; demo listings show a small "Demo" badge; expired cards are desaturated with "Closed".
Mobile: full-width single column. Desktop: 2 or 3 columns grid.

### 6.3 Filters
- Mobile: "Filters" button with active count badge opens a **bottom sheet** (up to 90% height) with grouped accordions; sticky footer with "Clear" (ghost) and "Show N results" (primary).
- Desktop: sidebar with accordions, facet counts in brown-500.
- Option rows: 44px tall touch targets, checkbox in orange, count aligned right.
- Quick filter chips row above results (horizontal scroll): Type chips, "Fully funded", "Closing soon", "Eligible for me".
- Active filters: removable peach-100 chips with an x icon.

### 6.4 Search field
56px tall, 16px radius, search icon left, clear button right, orange focus ring. Recent searches and suggestions in a dropdown/sheet.

### 6.5 Badges and chips
Pill, 28px tall, 12px horizontal padding, Caption text. Verified badge: teal-100 bg with a shield-check icon.

### 6.6 Tabs and segmented controls
Underline tabs with a 3px orange indicator; segmented control for list/kanban view on peach-50 track with white active pill.

### 6.7 Eligibility checklist
A card with a progress ring ("5 of 6"), then rows: teal check icon (pass), berry x icon (fail), sunflower question icon (unknown) with a short explanation and a "Complete profile" link where relevant.

### 6.8 Deadline countdown
Large number + unit ("9 days"), colored by urgency rules in 2.4, with the exact date below.

### 6.9 Tracker (Kanban)
Columns on peach-50 background, cards white. Column header shows count. Mobile: horizontal snap-scroll columns. Drag handle visible; also provide a "Move to..." menu for accessibility.

### 6.10 Forms and onboarding
Labels above inputs, helper text below, errors in berry-600 with an icon. Onboarding: progress bar (apricot-400 fill on sand-100 track), large friendly step titles, big selectable cards for choices, "Skip" always visible.

### 6.11 Feedback
- Toasts: bottom on mobile, top-right on desktop, 4 seconds, teal for success, berry for error.
- **Skeletons** for every list and detail page: sand-100 blocks with a subtle shimmer.
- **Empty states:** simple geometric illustration (simple circle and triangle compositions in orange tones, no photos), a clear sentence, and one action.

### 6.12 Admin panel
Same tokens but denser: 14px text, table with sticky header, row hover peach-50, status badges using the semantic colors.

---

## 7. Iconography and imagery

- Icons: `lucide-react`, 20px default, 1.75 stroke, inherit text color.
- Logo: wordmark "TopImkon" in Manrope 800 with a small rising-arrow or orange-leaf mark in orange-500 (simple SVG, provide light and dark variants).
- Illustrations: flat, geometric, built from the palette; at most 3 colors per illustration; no human faces.
- Organization logos: show on white rounded tiles with a sand-200 border so any logo looks fine; fallback is an initial letter on peach-100.
- Open Graph images: generated, cream background, orange accent, title in espresso.

---

## 8. Motion

- Durations 150-250 ms, ease-out. Page elements fade/slide up by 8px on enter.
- Respect `prefers-reduced-motion` (disable shimmer, slides, scale).
- No parallax, no autoplay carousels.

---

## 9. Accessibility

- Minimum touch target 44x44px.
- Visible focus on every interactive element.
- Semantic landmarks, labeled forms, alt text for logos (organization name).
- Dialogs and sheets trap focus and close with Escape.
- Test with keyboard only and with 200% text zoom.

---

## 10. Tailwind token starter (implement these semantic tokens consistently)

```css
:root {
  color-scheme: light;
  --orange-500:#FF8A33; --orange-600:#B84E06; --orange-700:#A94405;
  --apricot-400:#FFB982; --peach-100:#FFE6D0; --peach-50:#FFF3E8;
  --cream-25:#FFFAF4; --surface:#FFFFFF;
  --espresso-900:#2B1608; --cocoa-700:#5A2E12; --brown-500:#6B5545;
  --sand-200:#EBDCCB; --sand-100:#F5EBDD;
  --teal-700:#0E5A6B; --teal-500:#1B8A9C; --teal-100:#DDF0F3;
  --sunflower-400:#FFC53D; --sunflower-100:#FFF3CC;
  --plum-600:#7A3E7A; --plum-100:#F3E4F3;
  --berry-600:#B91C3B; --berry-100:#FDE3E9;
  --bg:var(--cream-25); --surface-raised:var(--surface);
  --text:var(--espresso-900); --text-2:var(--brown-500);
  --border:var(--sand-200); --primary:var(--orange-500); --on-primary:var(--espresso-900);
  --focus:var(--teal-700); --success:var(--teal-700); --success-bg:var(--teal-100);
  --warning: #7A5300; --warning-bg:var(--sunflower-100);
  --danger:var(--berry-600); --danger-bg:var(--berry-100);
}
[data-theme="dark"] {
  color-scheme: dark;
  --bg:#1A100A; --surface:#251912; --surface-raised:#30221A;
  --border:#4A382C; --text:#FBEFE3; --text-2:#C9B3A0;
  --orange-500:#FFA05A; --orange-600:#FFB982; --orange-700:#FFC49B;
  --apricot-400:#D98D58; --peach-100:#4A2D1C; --peach-50:#38251A;
  --cream-25:#1A100A; --espresso-900:#FBEFE3; --cocoa-700:#E5CBB6; --brown-500:#C9B3A0;
  --sand-200:#4A382C; --sand-100:#30221A;
  --teal-700:#5CC0D0; --teal-500:#5CC0D0; --teal-100:#173943;
  --sunflower-400:#FFD36B; --sunflower-100:#453817;
  --plum-600:#D6A0D6; --plum-100:#38253A;
  --berry-600:#FF6B88; --berry-100:#431F2A;
  --primary:#FFA05A; --on-primary:#2B1608; --focus:#5CC0D0;
  --success:#5CC0D0; --success-bg:#173943;
  --warning:#FFD36B; --warning-bg:#453817;
  --danger:#FF6B88; --danger-bg:#431F2A;
}
```

Use semantic tokens (`--bg`, `--surface`, `--text`, `--text-2`, `--border`, `--focus`, `--success`, `--danger`) in components. Keep palette tokens for accents; never hardcode color values in component markup. Verify every foreground/background pairing with an automated contrast check in both themes.

---

## 11. Page-level notes

- **Home:** cream background; hero band in orange-500 with espresso headline and a large white search field; below, type shortcuts as colorful pill tiles (colors from 2.5); closing-soon horizontal strip; For You preview; trust numbers on peach-50.
- **Explore:** neutral and fast; results are the focus; minimal decoration.
- **Detail:** key-facts bar on white card with icons; sticky bottom action bar on mobile (Save + Apply).
- **For You:** friendly greeting, profile completeness bar (apricot fill), tabs, cards with match badges.

---

## 12. Design acceptance checklist

1. No green appears in the product-defined palette, UI states, charts, illustrations or emails; preserve source-provided organization logos without recoloring them.
2. All text passes AA contrast in light and dark mode.
3. Uzbek special characters render correctly in every font weight used.
4. Every screen is usable at 360px width without horizontal scroll.
5. Every list has skeleton, empty and error states.
6. Focus ring is visible on orange and on cream backgrounds.
7. Emails use the same palette, a single column and an orange primary button.


---

## 13. AI assistant interface

The assistant is a native TopImkon experience and must use the existing tokens, typography, spacing, buttons, cards and semantic colors. Do not introduce a separate visual identity.

### 13.1 Entry points and layout
- Provide a clearly labeled assistant entry point in the main navigation or an existing high-visibility discovery area; avoid displacing the five primary mobile tabs without a documented navigation decision.
- Dedicated responsive assistant screen: conversation area, message composer, optional suggested prompts and contextual opportunity results. If no approved provider is configured, show the localized unavailable state instead of a fake conversation.
- On desktop, use a readable centered conversation column; on mobile, use a full-height layout that respects safe areas and the on-screen keyboard.
- Suggested prompts should be useful and concrete, for example finding fully funded opportunities, checking requirements or comparing two opportunities.

### 13.2 Messages and source cards
- User messages and assistant messages must be visually distinct but restrained.
- Render opportunity references using the existing OpportunityCard visual language in a compact result card; show title, organization, deadline, funding and a link to the canonical detail page only when those fields are present in source data.
- Show source attribution for opportunity-specific answers. Make it clear when a response is general guidance rather than verified listing data.
- Render Markdown safely; links must use safe protocols and open external sites with the platform's established safe-link attributes.
- Do not present model-generated values as official badges, verified facts or eligibility outcomes.

### 13.3 Tool confirmation
- Before saving an opportunity, changing a tracker entry or creating a reminder, show a concise action summary and explicit Confirm / Cancel controls.
- Show success only after the server confirms the operation. Show a recoverable error if the operation fails.
- Confirmation controls must be keyboard accessible and have clear focus states.

### 13.4 States and accessibility
- Include first-use/empty state, suggested prompts, streaming state, retryable error state, provider-unavailable state and usage-limit state.
- Provide stop-generation and retry controls where supported.
- Announce newly streamed assistant responses accessibly without repeatedly reading every token.
- Preserve keyboard focus, labels and minimum 44px touch targets. Focus indicators must meet the 3:1 non-text contrast requirement against their adjacent surfaces.
- Support reduced motion and avoid excessive typing animations.
- All UI copy must be localized in Uzbek, Russian and English.
- Test at 360px width, 200% zoom, keyboard-only navigation and light/dark themes.
