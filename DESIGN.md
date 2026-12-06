# TopImkon.uz: Design System (v3)

> Companion to `PROJECT_SPEC.md` and `ARCHITECTURE.md`. Defines how TopImkon looks and feels.
> Tags: **[MVP]** built in Stages 1-12, **[PLUS]** built later. Build MVP components only until launch.
>
> **v3 rewrites the whole look.** It replaces the warm v2 (orange / cream / espresso) with a
> calm, professional system, **dark-first**, plus browser-native motion and one
> atmospheric layer (the star sky). Written from scratch from two sources: `animationdsgn.md`
> and the owner's brief. The palette is now **"Midnight & Aurora"** (owner, 2026-12-06):
> a deep indigo base with violet, cyan, amber, rose and green accents. The old v2 palette is
> retired. **Green is allowed again** (owner, 2026-12-06); the no-green rule is removed.
>
> Token source of truth: `src/styles/tokens.css`. Machine mirror: `src/lib/design/tokens.ts`.
> `tests/contrast.test.ts` fails if the two drift apart, so ratios in section 2.9 are verified,
> not guessed. Hex values live only in those files (plus `icon.svg` and the OG image).

---

## 1. Brand direction

**Feeling:** calm, trustworthy, focused, modern. "A clear night sky over a serious opportunity platform."
**Brand color: deep indigo.** Primary `#4338CA` (light) / `#A5B4FC` (dark); links and focus `#6366F1`; dark surfaces `#1B2E60` on a near-black `#060810`. Background and cards are two clearly different steps — never a muddy in-between.
A tasteful accent family sits beside it: **violet, cyan, amber, rose and green**, used for type tags and filter chips.

**Hard rules:**
- **Green is allowed** (owner, 2026-12-06). It is a normal accent; success stays teal and errors stay berry.
- **No gradients or glow on components.** Flat fills. Only two deliberate atmospheric layers are allowed: the night-sky and snow backdrops (section 13).
- At most **two** accent families in one component (brand indigo + one tag hue).

**Personality:** calm, clear, honest, fast.
**Avoid:** neon gradients, glass on everything, heavy or coloured shadows, stock photos of students, more than three colors in one component.

---

## 2. Color system

CSS variables mapped into Tailwind (`@theme inline`). Components never use raw hex values.

### 2.1 Core palette (light mode)

| Token | Hex | Use |
|---|---|---|
| `--brand-900` | `#14388F` | **Primary button** bg, logo, headline accent ("brand"). White text (10.5:1) |
| `--brand-800` | `#0F2D75` | Primary hover / pressed. White text (12.7:1) |
| `--brand-700` | `#14388F` | Brand text on white or tint (10.5:1 / 8.6:1) |
| `--brand-500` | `#2859C9` | **Links, active menu, focus ring** (6.3:1 on white, 5.7:1 on tint) |
| `--brand-300` | `#8DB4F5` | Decoration and progress fills **only** (2.1:1 on white: never text or meaningful icons) |
| `--brand-100` | `#DCE8FF` | Selected chip, hover row, 3-14 day deadline bg |
| `--brand-50` | `#EEF4FF` | Section bg, alt card, skeleton, disabled bg, 14-30 day deadline bg |
| `--ink-900` | `#0B1533` | Primary text (18:1), hero band bg, footer bg |
| `--ink-600` | `#5B6785` | Secondary text: notes, dates, descriptions (5.6:1 on white) |
| `--line` | `#DCE4F5` | Borders, input outline, dividers |
| `--page` | `#FFFFFF` | **Page background**. Cards separate by a 1px line |
| `--surface` | `#FFFFFF` | Cards, sheets, inputs |

### 2.2 Reserved non-blue colors (kept from v2)

| Token | Hex | Use |
|---|---|---|
| `--teal-700` | `#0E5A6B` | **Success and info** only: saved, verified, "eligible", success toasts |
| `--teal-100` | `#DDF0F3` | Success/info backgrounds |
| `--berry-600` | `#B81D3E` | **Danger**: errors, destructive actions, urgent deadline |
| `--berry-100` | `#FDE3E9` | Error backgrounds |

These are the only non-blue colors allowed. `#D64545` is **not** used (4.38:1 on white — below AA).
`sunflower` and `plum` are **retired** (no extra accents).

### 2.3 Usage ratio

About 60% white surfaces, 30% ink + neutrals, 8% brand blue, 2% status (teal / berry).
Blue is for **actions, links and focus**, never a large flat block (except the single hero band).

### 2.4 Semantic mapping

| Meaning | Foreground | Background |
|---|---|---|
| Primary action | white | `--brand-900` (hover `--brand-800`) |
| Secondary action | `--brand-700` | `--brand-50` |
| Link / active | `--brand-500` | (transparent) |
| Success / saved / verified / info | `--teal-700` | `--teal-100` |
| Danger / error / urgent (under 3 days) | `--berry-600` | `--berry-100` |
| Deadline 3-14 days | `--brand-700` | `--brand-100` |
| Deadline 14-30 days | `--brand-700` | `--brand-50` |
| Deadline over 30 days / closed | `--ink-600` | `--brand-50` |
| Inverse surface (footer, hero, toast) | `#F2F6FF` | `#0B1533` |

### 2.5 Opportunity type tags (`badge.tsx`)

Types are **not** told apart by color any more. Every type tag is either **blue tint**
(`--brand-100` bg, `--brand-700` text) or **neutral** (`--brand-50` bg, `--ink-900` text), and
types are distinguished by **icon and name**. The `orange`, `sunflower`, `plum` and `espresso`
badge variants are removed. `type-color.ts` maps every type to `blue` or `neutral`.

### 2.6 Dark mode (`[data-theme='dark']`)

Dark is the **default** theme for new visitors.

| Meaning | Value |
|---|---|
| Page background | `#0B1533` (the star-sky canvas paints over it, section 13) |
| Surface (card) | `#13224A` |
| Surface raised | `#1B2F63` |
| Border | `#2A3C6E` |
| Primary text | `#F2F6FF` (16.6:1) |
| Secondary text | `#A9B6D6` (7.6:1 on card) |
| Primary button | bg `#9DBCFA`, text `#0B1533` (9.4:1) |
| Primary hover | bg `#7FA8F5`, text `#0B1533` (7.5:1) |
| Link / focus | `#9DBCFA` (8.1:1 on card) |
| Blue tint (chip, tag) | bg `#1B2F63`, text `#9DBCFA` (6.7:1) |
| Danger text | `#FF8DA3` (7.1:1 on card), bg `#431F2A` |
| Success / info | dark teal: text `#5EE7D5`, bg `#0C2C29` |
| Elevation | `rgba(0,0,0,0.35)` (card), `rgba(0,0,0,0.45)` (raised) |

Implemented with `data-theme="dark"` on `<html>` (the pre-paint script in `theme-script.ts`),
plus a manual toggle. Every semantic pair is re-checked in dark mode.

### 2.7 Type, layout and shape tokens

- Radius: buttons/inputs **12px**, cards **20px**, chips **full pill**, bottom sheets **24px** top corners.
- Elevation (light): `0 2px 8px rgba(11,21,51,0.06)` (card), `0 8px 24px rgba(11,21,51,0.10)` (raised). Soft, bluish-grey, never harsh black.
- Borders: 1px `--line`.

### 2.8 Contrast rules (WCAG AA)

- Body text **4.5:1** minimum; large text and UI components **3:1**.
- Never put white text on `--brand-500` for small text (6.3:1 is fine, but the accent is for links, not button fills). Primary buttons use `--brand-900`.
- Never use `--brand-300` for text or meaningful icons.
- Do not rely on color alone: deadline urgency also shows an icon and text ("Closes in 2 days").

### 2.9 Checked pairs (verified by `tests/contrast.test.ts`, both themes)

| Pair | Light | Dark |
|---|---|---|
| Body text on page | 18:1 | 16.6:1 |
| Secondary text on page / card | 5.6:1 | 7.6:1 |
| Primary button (white on brand-900 / navy on #9DBCFA) | 10.5:1 | 9.4:1 |
| Primary hover | 12.7:1 | 7.5:1 |
| Link on page / card | 6.3:1 | 8.1:1 |
| Blue tag (brand-700 on brand-100 / #9DBCFA on #1B2F63) | 8.6:1 | 6.7:1 |
| Secondary button (brand-700 on brand-50) | 9.6:1 | 8.5:1 |
| Success (teal) | 6.6:1 | AA+ |
| Danger (berry) | 5.3:1 | 7.1:1 |
| Inverse text | 16:1 | 16:1 |

---

## 3. Typography

- **Display / headings:** **Space Grotesk** (self-hosted via `next/font`). Tight tracking, `-0.02em`.
- **Body / UI:** **Inter** (variable, Latin + Cyrillic).
- **Accent:** **Instrument Serif** (italic) for one word in the hero. Decorative only, never body text.
- **Critical test:** the new Uzbek Latin alphabet (law of 21 Oct 2026) uses `Ö ö`, `Ğ ğ`, `Ş ş`, `Ç ç` and the apostrophe `’`. The `/dev/design` page renders "Özbekiston, ğoya, ma’lumot, Şahar, Çilonzor, ÖĞŞÇ öğşç, ЎЗБЕКИСТОН, Tashkent" in every weight. Old forms (oʻ gʻ, U+02BB) are still rendered because user content may contain them. If any glyph falls back to another font, switch and log it.
- Scale (mobile / desktop):

| Style | Size / line height | Weight |
|---|---|---|
| Display | 36/40 / 56/58 | 600 |
| H1 | 30/36 / 44/48 | 600 |
| H2 | 24/30 / 30/36 | 600 |
| H3 | 18/26 / 20/28 | 600 |
| Body | 16/24 | 400 |
| Small | 14/20 | 400 |
| Caption | 12/16 | 600 |

- Numbers (deadlines, amounts) use tabular figures. Max reading line length: 70 characters.

---

## 4. Layout, spacing, shape

- 4px base unit; scale 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- Mobile-first. Breakpoints 360 (base), 640, 768, 1024, 1280. Content max width 1200px; reading width 720px.
- Page padding: 16px mobile, 24px tablet, 32px desktop.
- Radius, borders and shadows: section 2.7.

---

## 5. Navigation and layout patterns [MVP]

- **Mobile:** sticky top bar (logo, search icon, language switch, avatar) + **bottom tab bar** with 4 items: Home, Explore, Saved, Profile. [PLUS] adds "For You" as the 5th item.
- **Desktop:** top navigation with centered search; Saved lives in the account menu ([PLUS]: For You, Tracker); Explore filters in a left sidebar (280px).
- Respect phone safe areas; bottom bar height 64px.
- Header and bottom bar are semi-transparent white/navy with a subtle blur (8-14px) over the page; text stays AA.
- Footer: deep navy (`--ink-900` / `#13224A` in dark) with light text; links use `--brand-500` (light) / `#9DBCFA` (dark).

---

## 6. Components

### 6.1 Buttons [MVP]
- **Primary:** `--brand-900` bg, **white** text, 48px tall (mobile), bold; hover `--brand-800`; pressed scale 0.98.
- **Secondary:** `--brand-50` bg, `--brand-700` text.
- **Outline:** `--surface` bg, `--line` border, `--ink-900` text; hover `--brand-50`.
- **Ghost:** text only, hover `--brand-50`.
- **Link:** `--brand-500` text, underline offset 4px; hover `--brand-900`.
- **Destructive:** `--berry-600` bg, white text.
- **On nav dark surfaces** (`onDark`, renamed from `onOrange`; hero and footer): solid variant `#9DBCFA` bg with `#0B1533` text; outline variant white border and white text.
- Focus ring: 3px `--brand-500` outline, 2px offset (a `--background` gap keeps it visible on any band).
- Disabled: `--brand-50` bg, `--ink-600` text.

### 6.2 Opportunity card [MVP] (most important component)
Top to bottom:
1. Row: organization logo (40px, rounded-xl) + organization name (Small, `--ink-600`) + save (bookmark) button on the right.
2. Title (H3, max 2 lines).
3. Meta row with icons: location (flag/emoji + city or "Online"), funding badge, level.
4. Tags: type tag (blue or neutral, 2.5), field tag (max 1 plus "+2").
5. Footer row: **deadline badge** (urgency colors, icon, "Closes in 9 days") on the left; **eligibility badge** (Eligible / Likely / Not eligible, only for logged-in users with a profile) on the right. [PLUS] On For You: **match badge** (brand tint, "92% match") and up to 2 "Why this" chips.

States: hover lifts 2px with raised shadow; verified cards show a teal check by the organization name; demo listings show a small "Demo" badge; **closed** cards are desaturated with "Closed".
Mobile: single column. Desktop: 2 or 3 columns.

### 6.3 Filters [MVP]
- Mobile: "Filters" button with active count opens a **bottom sheet** (up to 90% height) with grouped accordions; sticky footer with "Clear" (ghost) and "Show N results" (primary).
- Desktop: sidebar with accordions, facet counts in `--ink-600`.
- Option rows: 44px touch targets, blue checkbox/radio, count right-aligned.
- Quick chips row above results (horizontal scroll): Type chips, "Fully funded", "Closing soon", "Eligible for me".
- Active filters: removable `--brand-100` chips with an x icon.

### 6.4 Search field [MVP]
56px tall, 16px radius, search icon left, clear button right, blue focus ring. Recent searches and suggestions in a dropdown/sheet.

### 6.5 Badges and chips [MVP]
Pill, 28px tall, 12px horizontal padding, Caption text. Verified badge: `--teal-100` bg with shield-check icon.

### 6.6 Tabs and segmented controls
Underline tabs with a 3px `--brand-500` indicator [MVP in admin and detail]; segmented control for list/kanban view on `--brand-50` track with a white active pill [PLUS].

### 6.7 Eligibility checklist [MVP]
A card with a progress ring ("5 of 6"), then rows: teal check icon (pass), berry x icon (fail), ink question icon (unknown), each with a short explanation and a "Complete profile" link where relevant.

### 6.8 Deadline countdown [MVP]
Large number + unit ("9 days"), colored by the urgency rules in 2.4, exact date below. Closed state: "Closed on <date>" in `--ink-600` with a banner on the detail page. Rolling / unknown / yearly: show the type in words ("Rolling", "Usually opens in March").

### 6.9 Tracker (Kanban) [PLUS]
Columns on `--brand-50`, white cards, count in header. Mobile: horizontal snap-scroll columns. Drag handle visible; also a "Move to..." menu for accessibility.

### 6.10 Forms and onboarding [MVP]
Labels above inputs, helper text below, errors in `--berry-600` with an icon. Onboarding: progress bar (`--brand-300` on `--brand-50`), large friendly step titles, big selectable cards, "Skip" always visible.

### 6.11 Feedback [MVP]
- Toasts: bottom on mobile, top-right on desktop, 4 seconds; teal success, berry error.
- **Skeletons** for every list and detail page: `--brand-50`/`--brand-100` blocks with a subtle shimmer.
- **Empty states:** simple geometric illustration (circles and triangles in blue tones, no photos), a clear sentence, one action.

### 6.12 Admin panel [MVP]
Same tokens, denser: 14px text, table with sticky header, row hover `--brand-50`, status badges with semantic colors. The Telegram post generator shows the generated text in a wrapped textarea with a large "Copy" button.

---

## 7. Iconography and imagery

- Icons: `lucide-react`, 20px default, 1.75 stroke, inherit text color.
- Logo: wordmark "TopImkon" in Space Grotesk with a small rising-arrow mark. Mark color: `#14388F` light, `#9DBCFA` on the navy/inverse surface (uses the token, not a hard-coded hex).
- Illustrations: flat, geometric, blue family only; max 3 colors; no human faces.
- Organization logos: white rounded tiles with a `--line` border; fallback is an initial letter on `--brand-100`.
- `src/app/icon.svg`: `#14388F` rounded square, white glyph.
- Open Graph images: generated, white background, blue accent, title in `--ink-900`.

---

## 8. Motion [MVP], native-first

Motion is **meaning, not decoration**. Every animation 150-400ms (entrances up to 500ms), `ease-out`
`cubic-bezier(0.22,0.61,0.21,1)`. Animate only `transform` / `opacity` / `filter`—never `width`,
`height`, `top`, `left` or `box-shadow` in a hot path.

- **Native before libraries** (0 KB): use `animation-timeline: view()` for section reveals, a
  `scroll(root)` progress bar, `@view-transition { navigation: auto }` for page/section changes,
  and `@starting-style` for menus, sheets and toasts. `IntersectionObserver` only where CSS is
  awkward (one-shot counters, stagger).
- **Reveals:** fade/slide up 8-24px, staggered 30-80ms; never animate body copy.
- **Micro-interactions:** button press scale, save/bookmark toggle, form error shake, skeleton
  shimmer. Magnetic buttons on fine pointers only.
- **Restraint:** one motion in the user's focus at a time; **no parallax**, no autoplay carousels.
- **Reduced motion:** `prefers-reduced-motion: reduce` disables everything (a global reset in
  `globals.css`). The site must be fully readable and usable with zero animation.
- **Layout stability:** reserve space for anything that animates in; motion never shifts the page.
- **Budgets:** total JS under ~200 KB gzipped; keep long tasks short. Re-check every animation at
  360px and in reduced-motion before shipping.

---

## 9. Accessibility

- Minimum touch target 44x44px.
- Visible focus on every interactive element (section 6.1).
- Semantic landmarks, labeled forms, alt text for logos (organization name).
- Dialogs and sheets trap focus and close with Escape.
- Test with keyboard only and at 200% text zoom.
- Never color-only meaning (section 2.8).

---

## 10. Token starter (source of truth: `src/styles/tokens.css`)

```css
:root {
  /* brand (light) */
  --brand-900:#14388F; --brand-800:#0F2D75; --brand-700:#14388F; --brand-500:#2859C9;
  --brand-300:#8DB4F5; --brand-100:#DCE8FF; --brand-50:#EEF4FF;
  --ink-900:#0B1533; --ink-600:#5B6785; --line:#DCE4F5;
  --page:#FFFFFF; --surface:#FFFFFF;
  /* reserved status colors (kept) */
  --teal-700:#0E5A6B; --teal-100:#DDF0F3; --berry-600:#B81D3E; --berry-100:#FDE3E9;
}
[data-theme='dark'] {
  --page:#0B1533; --surface:#13224A; --surface-raised:#1B2F63; --border:#2A3C6E;
  --foreground:#F2F6FF; --muted-foreground:#A9B6D6;
  --primary:#9DBCFA; --primary-foreground:#0B1533; --brand-500:#9DBCFA;
  --tag-blue-bg:#1B2F63; --tag-blue-fg:#9DBCFA;
  --teal-700:#5EE7D5; --teal-100:#0C2C29; --berry-600:#FF8DA3; --berry-100:#431F2A;
}
```

Semantic tokens (`--background`, `--foreground`, `--primary`, `--card`, ...) map to the palette
above in light and dark, so components never branch on theme.

---

## 11. Page-level notes

- **Home [MVP]:** the star-sky backdrop behind the hero (dark theme); hero text on the sky with a
  translucent kicker pill and the search field; type shortcuts as one hue per family (2.5);
  closing-soon strip; featured listings; "How it works"; trust numbers on `--brand-50`.
- **Explore [MVP]:** neutral and fast; results are the focus; minimal decoration.
- **Detail [MVP]:** key-facts bar on a white card with icons; sticky bottom action bar on mobile (Save + Apply).
- **For You [PLUS]:** friendly greeting, profile completeness bar (blue fill), tabs, cards with match badges.

---

## 12. Design acceptance checklist

1. Green may appear only through the green accent tokens, never as an arbitrary value. Success uses teal, errors berry.
2. All text passes AA contrast in light and dark mode (verified with a tool, not by eye).
3. Uzbek special characters render correctly in every font weight used.
4. Every screen is usable at 360px width without horizontal scroll.
5. Every list has skeleton, empty and error states.
6. Focus ring is visible on white, on blue and on the navy bands.
7. Emails (Plus) use the same palette, a single column, and a blue primary button.
8. No raw hex outside `tokens.css`, `tokens.ts`, `icon.svg` and the OG image.
9. No gradients or glow on components; the only atmospheric layer is the star-sky backdrop.

---

## 13. Background & atmosphere — the star sky (dark theme)

The only atmospheric layer, and intentionally the only "special" visual in the product.

- **Main background = a real night sky** (`docs/proto/stars.html` → `src/components/layout/sky-background.tsx`):
  pitch-dark base with faint airglow, a vignette and film grain; stars in **three brightness
  tiers** (~62% tiny / ~28% mid / ~10% bright); **real star colours by temperature**; a slow,
  visible **twinkle**; the whole field **drifts slowly**; bright stars **sparkle** now and then;
  **meteors** with a bright head and a long fading train cross every few seconds. No Milky Way.
- **Rules:** one canvas, **0 KB libraries**; device-pixel-ratio capped (1.6) and pixels capped
  (3.2M); ~30 fps cap; **paused when the tab is hidden**; **frozen to a single still frame** under
  `prefers-reduced-motion`; hidden entirely in the light theme (the white page shows instead).
- **Content sits above it:** the page wrapper is `relative z-10`, the sky is `fixed inset-0 z-0`.
  Cards and text keep their own opaque surfaces, so the sky never hurts contrast.
- **Alternative (not chosen as the main background):** the full-screen canvas aurora (rejected as
  "muddy") and the wind+trees scene (`docs/proto/bg-lab.html`) remain as separate, optional
  variants. They are not part of the default look.

> **Open with the owner:** the blue brief below says "flat navy hero, no gradient, no glow".
> The star-sky backdrop is the owner's earlier accepted background. v3 keeps the sky as the dark
> backdrop and keeps components flat. If the owner prefers the pure flat navy hero, remove
> `<SkyBackground />` and set the dark hero band to `#0B1533`.
