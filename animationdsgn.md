# ANIMATION_NOTES.md â€” motion research and decisions

> This is an optional research note, not an implementation specification. Current rules live in `DESIGN.md`; implementation truth is the code. Read this file only when changing motion or the atmospheric background.

## Adopted direction

TopImkon uses restrained, browser-native motion. The signature atmosphere is a dark-theme star sky, not a full-screen aurora wash. Components remain readable and mostly flat; navigation may use a restrained liquid-glass treatment. The design is applied directly to the production app in small, testable changes.

## Keep

- CSS/browser-native motion before libraries: `animation-timeline`, View Transitions and `@starting-style` where support/fallbacks are safe.
- Short opacity/transform transitions; no layout-shifting animation.
- Selected Home section reveals, short hero entrance, typewriter search placeholder, and page cross-fade only when they remain performant and accessible.
- Star-sky background in dark theme; pause when the document is hidden, avoid expensive resize rebuilds, and hide/simplify in light theme.
- Respect `prefers-reduced-motion`; static content must remain complete and usable.
- Liquid-glass only on primary navigation surfaces, not every component.
- Spotlight effect only on suitable fine-pointer devices and never in a way that changes text contrast.

## Rejected / superseded directions

- Full-screen muddy aurora wash: rejected by owner.
- Wind/trees background and alternative aurora ribbons: research prototypes only; not current product requirements.
- â€œFan-made only / do not touch `src/` until the endâ€ integration rule: superseded. Approved design work is integrated directly in small slices.
- Heavy WebGL, Spline, shader effects, smooth-scroll libraries, parallax, autoplay carousels and animation libraries for tiny effects: do not add without a measured case and owner approval.
- Old orange/cream/espresso palette and old blue-only palette: superseded by â€œMidnight & Auroraâ€.

## Implementation checklist

1. Confirm the target effect is still present in `DESIGN.md` and current UI.
2. Prefer CSS/native APIs; check browser support and provide a static fallback.
3. Animate only transform/opacity where possible; reserve layout space.
4. Check 360px mobile, desktop, light/dark, keyboard interaction and reduced motion.
5. Measure performance before adding a dependency or canvas/WebGL effect.
6. Remove dead prototypes after the owner approves the production implementation; keep research prototypes out of production routes.

## Historical source

The original 559-line research log and its external references were intentionally condensed to reduce repeated context loading. If a specific source, trend or prototype must be recovered, consult the original archived copy outside this optimized document set. Do not treat old candidate palettes or prototype ideas as approved decisions.
