# DESIGN.md â€” TopImkon visual system

> Visual source of truth for implementation. Product behavior: `PROJECT_SPEC.md`. Technical constraints: `ARCHITECTURE.md`.
> **Do not infer token values from this document:** `src/styles/tokens.css` is canonical; `src/lib/design/tokens.ts` is its typed mirror. Verify both before changing colors.

## 1. Direction

**Midnight & Aurora:** calm, trustworthy, modern opportunity platform. Dark theme is the default; light theme remains fully supported. The visual signature is a deep navy night-sky background with restrained atmospheric detail, clear elevated surfaces, colorful but controlled opportunity-type accents, and crisp typography.

Principles:
- Content and opportunity details stay more prominent than decoration.
- Use color to group opportunity types and filter categories; never use color as the only meaning cue.
- Use atmosphere on the page background, not decorative effects on every component.
- Avoid generic stock-photo student imagery, neon gradients, excessive glow, and unnecessary animation.
- Keep the interface fast, readable, responsive and accessible.

## 2. Tokens and color use

- All component colors come from semantic CSS variables / Tailwind token mappings. No raw hex in components.
- Exact values are owned by `src/styles/tokens.css`; `src/lib/design/tokens.ts` must match. Tests are authoritative for contrast.
- Dark surfaces must be visibly distinct: page background â†’ card surface â†’ raised surface. Do not flatten everything into one navy.
- Light theme uses a cool, pale background with clear card boundaries.
- Accent families include indigo, violet, cyan, amber, rose and green. Green is allowed.
- Success/verified uses the dedicated success token; danger/error uses the danger token. Do not repurpose status colors for decorative tags.
- Opportunity type tags and corresponding quick filters use the type-color mapping in `src/lib/design/type-color.ts` (or its current equivalent). Do not recreate a second mapping in components.
- Limit one component to the brand color plus at most one accent family. Maintain WCAG AA text contrast and 3:1 for meaningful UI boundaries/icons.

## 3. Typography

- Headings: Space Grotesk.
- Body and interface: Inter.
- Instrument Serif italic is decorative only, used sparingly in the hero if still present in the implementation.
- Keep text hierarchy compact: display â†’ H1 â†’ H2 â†’ H3 â†’ body â†’ small/caption. Avoid long line lengths; body copy should remain comfortable to scan.
- Test Uzbek, Russian and English glyphs, including `Ã¶ ÄŸ ÅŸ Ã§ â€™`, Cyrillic and legacy user-entered spellings. Never allow fallback glyphs to change the visual weight unexpectedly.
- Use tabular numerals for deadlines, counts and amounts.

## 4. Layout and responsive behavior

- Mobile-first; minimum supported layout width 360px.
- Use the existing 4px spacing scale and semantic radius tokens.
- Main content is centered with a readable maximum width; detail/article text is narrower than full-width dashboards.
- Mobile: compact sticky header and bottom navigation; respect safe-area insets.
- Desktop: top navigation, centered content, Explore filters in a sidebar.
- No horizontal page overflow at 360px, 390px, tablet or desktop. Test after rotation and with browser zoom.

## 5. Core components

### Opportunity card

1. Organization identity and save action.
2. Clear title, clamped to a consistent number of lines.
3. Key facts: location/online, funding and education level.
4. Type and field tags.
5. Deadline state with text + icon; never color alone.

Do not show a personal â€œmatch / not matchâ€ score on MVP cards. Eligibility details belong on the opportunity detail page and the eligibility filter. Personalized match scores belong to PLUS For You only.

### Search and filters

- Search is prominent and usable on Home and Explore.
- Mobile filters use a bottom sheet with a clear result action; desktop uses a sidebar.
- Active filters are removable chips; selected state must remain visible and accessible.
- Filter changes must feel immediate; do not introduce a full-page navigation for every tap if the current client-first implementation can handle it.
- URL state must remain shareable and survive refresh/back/forward navigation.

### Detail page

- Show title, organization, key facts, deadline, eligibility checklist, source and application links, description, required documents and actions.
- Make official source/application links easy to distinguish from TopImkon content.
- Closed/archived states must never look like an open opportunity.

### Forms, admin and feedback

- Labels above fields; helper text below; errors adjacent to the relevant field.
- Admin is denser than public pages but uses the same tokens and semantic statuses.
- Every list/page needs loading, empty and error states.
- Toasts are brief and do not obscure primary actions.

## 6. Motion and signature details

Motion is functional, restrained and progressively enhanced. Prefer CSS/browser-native APIs; do not add a motion library for a small effect.

Current documented patterns (keep only if they remain present in code):
- Dark-theme star-sky backdrop; hidden or simplified in light theme.
- Liquid-glass treatment on the main navigation only, not every card.
- Short hero entrance and typewriter search placeholder; reduced-motion users get a static placeholder.
- Scroll reveal for selected Home sections; no animation of long body text.
- Page cross-fade where browser support allows.
- Bento layout for Home â€œHow it worksâ€ / trust content and subtle pointer spotlight on suitable desktop cards.

Rules:
- Animate opacity/transform where possible; avoid layout-triggering animation.
- No autoplay carousel, parallax, or heavy WebGL/canvas effects without explicit approval and a measured performance case.
- Respect `prefers-reduced-motion`; all content and controls must work without animation.
- Pause expensive background effects when the tab is hidden; avoid rebuilding scenes on mobile address-bar resize.
- Keep animation short and purposeful. Motion must never delay access to search or content.

## 7. Accessibility and quality gates

- WCAG AA text contrast; visible focus for every control.
- Minimum touch target 44Ã—44px.
- Keyboard navigation, labeled controls, semantic landmarks and dialog focus management.
- Do not communicate status by color alone.
- Test 360px mobile, 200% zoom, light and dark themes, keyboard-only use, and reduced motion.
- Run the design-token/contrast tests after any token change.

## 8. Implementation references

- CSS tokens: `src/styles/tokens.css`.
- Typed token mirror: `src/lib/design/tokens.ts`.
- Contrast checks: `tests/contrast.test.ts` (confirm current path before editing).
- Design preview: `/[locale]/dev/design`; staff-only in production. Do not expose it publicly.
- Opportunity type colors: current `type-color` utility; search the repository if the path has changed.

**Documentation limitation:** this file records the latest code-backed design decisions found in the project notes. A true visual audit of every live page (Home, Explore, detail, auth, admin; desktop and mobile) still requires current screenshots or direct browser inspection. Do not invent pixel-level details from text-only page extraction.
