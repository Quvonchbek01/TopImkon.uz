# TopImkon.uz: Design System (v2)

> Companion to PROJECT_SPEC.md and ARCHITECTURE.md. Defines how TopImkon looks and feels.
> Tags: **[MVP]** built in Stages 1-12, **[PLUS]** built later. Build MVP components only until launch.
> v2 changes: orange-600/700 and berry-600 were darkened because the v1 values failed WCAG AA for small text (orange-700 on peach-100 was about 4.2:1; berry-600 on berry-100 about 4.1:1). Ratios in section 2.7 were calculated by hand: **re-check with a contrast tool in the Stage 1 design page.**

---

## 1. Brand direction

**Feeling:** energetic, optimistic, warm, trustworthy, youthful but serious about opportunity. "Sunrise of a new chapter".
**Brand color: bright, clean, vivid orange (`#FF8A33`).** Lighter and fresher than carrot orange, and different from the green and blue of most competitors.
**Hard rule: no green anywhere in the UI**, including success states, charts and illustrations. Success uses teal.

Personality: warm, bold, clear, friendly, fast.
Avoid: corporate grey-blue, neon gradients, stock photos of students, heavy shadows, more than 3 colors in one component.

---

## 2. Color system

CSS variables mapped into Tailwind (`theme.extend.colors`). Components never use raw hex values.

### 2.1 Core palette (light mode)

| Token | Hex | Use |
|---|---|---|
| `--orange-500` | `#FF8A33` | Brand, primary buttons (with espresso text), highlights, active icons |
| `--orange-600` | `#B84E06` | Hover/pressed for primary (white text allowed), large orange text |
| `--orange-700` | `#A34400` | Orange text on light backgrounds, buttons with white text |
| `--apricot-400` | `#FFB982` | Illustration accents, progress fills |
| `--peach-100` | `#FFE6D0` | Selected chips, tinted cards, hover rows |
| `--peach-50` | `#FFF3E8` | Subtle section backgrounds |
| `--cream-25` | `#FFFAF4` | **Page background** |
| `--surface` | `#FFFFFF` | Cards, sheets, inputs |
| `--espresso-900` | `#2B1608` | Primary text, dark surfaces |
| `--cocoa-700` | `#5A2E12` | Headings on tinted backgrounds |
| `--brown-500` | `#6B5545` | Secondary text |
| `--sand-200` | `#EBDCCB` | Borders and dividers |
| `--sand-100` | `#F5EBDD` | Disabled backgrounds, skeletons |

### 2.2 Harmonizing colors

| Token | Hex | Use |
|---|---|---|
| `--teal-700` | `#0E5A6B` | **Secondary**: links, secondary buttons, info, "verified" badge |
| `--teal-500` | `#1B8A9C` | Secondary icons, charts, success icon |
| `--teal-100` | `#DDF0F3` | Info and success backgrounds |
| `--sunflower-400` | `#FFC53D` | "New" badge, match badge, stars |
| `--sunflower-100` | `#FFF3CC` | Warning backgrounds |
| `--plum-600` | `#7A3E7A` | Tertiary accent for tags and charts |
| `--plum-100` | `#F3E4F3` | Plum tag background |
| `--berry-600` | `#B81D3E` | Urgent deadline, destructive actions, errors |
| `--berry-100` | `#FDE3E9` | Error backgrounds |

### 2.3 Usage ratio

About 60% cream/white surfaces, 25% neutrals (espresso, brown, sand), 10% orange, 5% teal/sunflower/plum. Orange is for **actions and focus**, not large flat backgrounds (except the hero band and one CTA section).

### 2.4 Semantic mapping

| Meaning | Foreground | Background |
|---|---|---|
| Primary action | espresso on `--orange-500` (or white on `--orange-700`) | |
| Secondary action | `--teal-700` | `--teal-100` |
| Success / saved / verified | `--teal-700` | `--teal-100` |
| Info | `--teal-700` | `--teal-100` |
| Warning (deadline 14-30 days) | `#7A5300` | `--sunflower-100` |
| Danger / urgent (under 3 days, errors) | `--berry-600` | `--berry-100` |
| Deadline 3-14 days | `--orange-700` | `--peach-100` |
| Deadline over 30 days | `--brown-500` | `--sand-100` |
| Match percentage badge [PLUS] | espresso | `--sunflower-400` |

### 2.5 Opportunity type colors (tags and icons)

| Type group | Color |
|---|---|
| internship, job_entry | orange (peach-100 bg, orange-700 text) |
| scholarship_*, grant | teal (teal-100 bg, teal-700 text) |
| summer_school, course | sunflower (sunflower-100 bg, `#7A5300` text) |
| exchange, volunteering | plum (plum-100 bg, plum-600 text) |
| research_program, fellowship | espresso tint (sand-100 bg, espresso text) |
| competition, conference | berry tint (berry-100 bg, berry-600 text) |

### 2.6 Dark mode

| Token | Hex |
|---|---|
| `--bg` | `#1A100A` |
| `--surface` | `#251912` |
| `--surface-raised` | `#30221A` |
| `--border` | `#4A382C` |
| `--text` | `#FBEFE3` |
| `--text-2` | `#C9B3A0` |
| `--primary` | `#FFA05A` (dark text on it: `#2B1608`) |
| `--teal` | `#5CC0D0` |
| `--sunflower` | `#FFD36B` |
| `--berry` | `#FF6B88` |

Implement with `prefers-color-scheme` plus a manual toggle (`data-theme="dark"`). Lower image/illustration brightness slightly in dark mode. Check every semantic pair in dark mode too.

### 2.7 Contrast rules (WCAG AA) and checked pairs

- Body text 4.5:1 minimum; large text and UI components 3:1.
- Never put white text on `--orange-500`; use espresso. White is allowed on `--orange-600` and darker.
- Never use orange text smaller than 18px unless it is `--orange-700`.
- Do not rely on color alone: deadline urgency also shows an icon and text ("Closes in 2 days").

Hand-calculated ratios (approximate, verify in Stage 1):

| Pair | Ratio |
|---|---|
| espresso on orange-500 | about 7.3:1 |
| white on orange-600 (`#B84E06`) | about 5.1:1 |
| orange-700 (`#A34400`) on peach-100 | about 5.2:1 |
| orange-700 on cream-25 / white | about 6.0 / 6.2:1 |
| berry-600 (`#B81D3E`) on berry-100 | about 5.3:1 |
| teal-700 on teal-100 | about 6.6:1 |
| plum-600 on plum-100 | about 6.1:1 |
| brown-500 on cream-25 | about 6.7:1 |

---

## 3. Typography

- **Font:** **Manrope** (variable) for everything; supports Latin, Latin Extended and Cyrillic. Load via `next/font` (self-hosted).
- **Critical test:** the new Uzbek Latin alphabet (law of 21 Oct 2026) uses `Ö ö`, `Ğ ğ`, `Ş ş`, `Ç ç` and the apostrophe `’`. Render a test page with "Özbekiston, ğoya, ma’lumot, Şahar, Çilonzor, ÖĞŞÇ öğşç, ЎЗБЕКИСТОН, Tashkent" and confirm all glyphs show correctly in every weight used, including bold and uppercase. Also render the old forms (oʻ gʻ, U+02BB) because user content may still contain them. If any glyph falls back to another font, switch to a font that has it (for example Onest or Inter) and log the decision.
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

- Numbers (deadlines, amounts) use tabular figures. Max line length for descriptions: 70 characters.

---

## 4. Layout, spacing, shape

- 4px base unit; scale 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- Mobile-first. Breakpoints 360 (base), 640, 768, 1024, 1280. Content max width 1200px; reading width 720px.
- Page padding: 16px mobile, 24px tablet, 32px desktop.
- Radius: inputs/buttons 12px, cards 20px, chips full pill, bottom sheets 24px top corners.
- Shadows: soft, warm-tinted (`rgba(43,22,8,0.06)` y2 blur 8; `0.10` y8 blur 24 for raised). No harsh black shadows.
- Borders: 1px `--sand-200`.

---

## 5. Navigation and layout patterns [MVP]

- **Mobile:** sticky top bar (logo, search icon, language switch, avatar) + **bottom tab bar** with 4 items in MVP: Home, Explore, Saved, Profile. [PLUS] adds "For You" as the 5th item.
- **Desktop:** top navigation with centered search; Saved in the account menu ([PLUS]: For You, Tracker); Explore filters in a left sidebar (280px).
- Respect phone safe areas; bottom bar height 64px.
- Footer: deep espresso background, cream text, orange hover on links.

---

## 6. Components

### 6.1 Buttons [MVP]
- **Primary:** orange-500 bg, espresso text, 48px tall (mobile), bold; hover orange-600 with white text; pressed scale 0.98.
- **Secondary:** teal-100 bg, teal-700 text.
- **Outline:** surface bg, sand-200 border, espresso text; hover peach-50.
- **Ghost:** text only, hover peach-50.
- **Destructive:** berry-600 bg, white text.
- Focus ring: 3px `--teal-500` outline, 2px offset (visible on orange and cream).
- Disabled: sand-100 bg, brown-500 text.

### 6.2 Opportunity card [MVP] (most important component)
Top to bottom:
1. Row: organization logo (40px, rounded-xl) + organization name (Small, brown-500) + save (bookmark) button on the right.
2. Title (H3, max 2 lines).
3. Meta row with icons: location (flag/emoji + city or "Online"), funding badge, level.
4. Tags: type tag (color per 2.5), field tag (max 1 plus "+2").
5. Footer row: **deadline badge** (urgency colors, icon, "Closes in 9 days") on the left; **eligibility badge** (Eligible / Likely / Not eligible, only for logged-in users with a profile) on the right. [PLUS] On For You: **match badge** (sunflower, "92% match") and up to 2 "Why this" chips.

States: hover lifts 2px with raised shadow; verified cards show a teal check by the organization name; demo listings show a small "Demo" badge; **closed** cards are desaturated with "Closed".
Mobile: single column. Desktop: 2 or 3 columns.

### 6.3 Filters [MVP]
- Mobile: "Filters" button with active count opens a **bottom sheet** (up to 90% height) with grouped accordions; sticky footer with "Clear" (ghost) and "Show N results" (primary).
- Desktop: sidebar with accordions, facet counts in brown-500.
- Option rows: 44px touch targets, orange checkbox, count right-aligned.
- Quick chips row above results (horizontal scroll): Type chips, "Fully funded", "Closing soon", "Eligible for me".
- Active filters: removable peach-100 chips with an x icon.

### 6.4 Search field [MVP]
56px tall, 16px radius, search icon left, clear button right, orange focus ring. Recent searches and suggestions in a dropdown/sheet.

### 6.5 Badges and chips [MVP]
Pill, 28px tall, 12px horizontal padding, Caption text. Verified badge: teal-100 bg with shield-check icon.

### 6.6 Tabs and segmented controls
Underline tabs with a 3px orange indicator [MVP in admin and detail]; segmented control for list/kanban view on peach-50 track with white active pill [PLUS].

### 6.7 Eligibility checklist [MVP]
A card with a progress ring ("5 of 6"), then rows: teal check icon (pass), berry x icon (fail), sunflower question icon (unknown), each with a short explanation and a "Complete profile" link where relevant.

### 6.8 Deadline countdown [MVP]
Large number + unit ("9 days"), colored by urgency rules in 2.4, exact date below. Closed state: "Closed on <date>" in brown-500 with a banner on the detail page. Rolling / unknown / yearly: show the type in words ("Rolling", "Usually opens in March").

### 6.9 Tracker (Kanban) [PLUS]
Columns on peach-50, white cards, count in header. Mobile: horizontal snap-scroll columns. Drag handle visible; also a "Move to..." menu for accessibility.

### 6.10 Forms and onboarding [MVP]
Labels above inputs, helper text below, errors in berry-600 with an icon. Onboarding: progress bar (apricot-400 on sand-100), large friendly step titles, big selectable cards, "Skip" always visible.

### 6.11 Feedback [MVP]
- Toasts: bottom on mobile, top-right on desktop, 4 seconds; teal success, berry error.
- **Skeletons** for every list and detail page: sand-100 blocks with subtle shimmer.
- **Empty states:** simple geometric illustration (circles and triangles in orange tones, no photos), a clear sentence, one action.

### 6.12 Admin panel [MVP]
Same tokens, denser: 14px text, table with sticky header, row hover peach-50, status badges with semantic colors. The Telegram post generator shows the generated text in a monospace-free, wrapped textarea with a large "Copy" button.

---

## 7. Iconography and imagery

- Icons: `lucide-react`, 20px default, 1.75 stroke, inherit text color.
- Logo: wordmark "TopImkon" in Manrope 800 with a small rising-arrow mark in orange-500 (simple SVG, light and dark variants).
- Illustrations: flat, geometric, from the palette; max 3 colors; no human faces.
- Organization logos: white rounded tiles with sand-200 border; fallback is an initial letter on peach-100.
- Open Graph images: generated, cream background, orange accent, title in espresso.

---

## 8. Motion

- Durations 150-250 ms, ease-out. Page elements fade/slide up 8px on enter.
- Respect `prefers-reduced-motion` (disable shimmer, slides, scale).
- No parallax, no autoplay carousels.

---

## 9. Accessibility

- Minimum touch target 44x44px.
- Visible focus on every interactive element.
- Semantic landmarks, labeled forms, alt text for logos (organization name).
- Dialogs and sheets trap focus and close with Escape.
- Test with keyboard only and at 200% text zoom.

---

## 10. Tailwind token starter (the AI refines it)

```css
:root {
  --orange-500:#FF8A33; --orange-600:#B84E06; --orange-700:#A34400;
  --apricot-400:#FFB982; --peach-100:#FFE6D0; --peach-50:#FFF3E8;
  --cream-25:#FFFAF4; --surface:#FFFFFF;
  --espresso-900:#2B1608; --cocoa-700:#5A2E12; --brown-500:#6B5545;
  --sand-200:#EBDCCB; --sand-100:#F5EBDD;
  --teal-700:#0E5A6B; --teal-500:#1B8A9C; --teal-100:#DDF0F3;
  --sunflower-400:#FFC53D; --sunflower-100:#FFF3CC;
  --plum-600:#7A3E7A; --plum-100:#F3E4F3;
  --berry-600:#B81D3E; --berry-100:#FDE3E9;
}
[data-theme="dark"] {
  --bg:#1A100A; --surface:#251912; --surface-raised:#30221A; --border:#4A382C;
  --text:#FBEFE3; --text-2:#C9B3A0; --primary:#FFA05A;
  --teal:#5CC0D0; --sunflower:#FFD36B; --berry:#FF6B88;
}
```

Semantic tokens (`--color-text`, `--color-bg`, `--color-primary`, ...) map to the palette above in light and dark, so components never branch on theme.

---

## 11. Page-level notes

- **Home [MVP]:** cream background; hero band in orange-500 with espresso headline and a large white search field; type shortcuts as colorful pill tiles (2.5); closing-soon horizontal strip; featured listings; "How it works"; trust numbers on peach-50.
- **Explore [MVP]:** neutral and fast; results are the focus; minimal decoration.
- **Detail [MVP]:** key-facts bar on a white card with icons; sticky bottom action bar on mobile (Save + Apply).
- **For You [PLUS]:** friendly greeting, profile completeness bar (apricot fill), tabs, cards with match badges.

---

## 12. Design acceptance checklist

1. No green appears anywhere (UI, charts, illustrations, emails).
2. All text passes AA contrast in light and dark mode (verified with a tool, not by eye).
3. Uzbek special characters render correctly in every font weight used.
4. Every screen is usable at 360px width without horizontal scroll.
5. Every list has skeleton, empty and error states.
6. Focus ring is visible on orange and on cream backgrounds.
7. Emails (Plus) use the same palette, a single column and an orange primary button.
