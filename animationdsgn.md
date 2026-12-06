# Modern Web Design & Motion — research notes (2026)

> **What this file is.** Findings from a web study (April–December 2026 sources:
> design blogs, Awwwards winners, UI engineering posts, YouTube channels). It is
> **research, not a rulebook**. The parts we actually adopt get written into the new
> `DESIGN.md` (v3) and logged in `PROJECT_SPEC.md` §18.
>
> Status: research | Owner: TopImkon | Created: 2026-12-04

---

## 0. Owner summary (UZ, qisqacha)

- 2026’da **“shishasimon” (glass) dizayn qaytdi**, lekin aqlli tarzda: blur kamroq
  (8–14px), matn kontrasti AA saqlanadi, blur **vazifa** bajaradi (hierarxiya/fokus),
  shunchaki bezak emas.
- **Animatsiya endi performance’ga zarar emas.** Brauzerning o‘zida (CSS) scroll va
  sahifa o‘tish animatsiyalari bor: `animation-timeline`, View Transitions API,
  `@starting-style`. Ko‘p joyda og‘ir JS kutubxona **kerak emas**.
- **Trend:** to‘q (dark) rejim — boshidan, “toggle” emas; **bento** (katakli) joylashuv;
  **kinetik tipografiya** (shrift scroll’da o‘zgaradi); **micro-interactions**.
- **Oltin qoida:** har bir animatsiya **ma’no** beradi, 150–400ms, faqat
  `transform`/`opacity`, `prefers-reduced-motion`’da o‘chadi. “Award-site”lar ham
  **vazminlik + bir kuchli g‘oya** bilan yutadi, 500 xil effekt bilan emas.
- **Bizga xulosa:** Aurora konseptimiz trendlarga mos. JS kutubxonasiz, native CSS
  bilan boshlaymiz; faqat kerak bo‘lsa `Motion` qo‘shamiz.

---

## 1. The 2026 landscape in one paragraph

The creative centre of gravity moved from *layout* to *depth and motion*. Flat design
gave way to layered, spatial pages; glassmorphism matured instead of dying; dark mode
became a design-system decision made on day one; and browser-native motion (scroll
timelines, view transitions) let us build expressive animation **without** the JS
libraries that used to be mandatory. Awwwards’ Site of the Year contenders push WebGL
hard, but the *daily* winners — the realistic target — win on **one strong idea,
carried through, with engineering discipline**.

---

## 2. Trends that matter (and what to take / skip)

| Trend | 2026 state | Take for TopImkon | Skip / caution |
|---|---|---|---|
| **Glassmorphism 2.0** | Peak (~60% adoption) | Frosted nav + cards over a moving gradient background; `backdrop-filter: blur(8–14px)`; keep text contrast ≥ 4.5:1 | Blur on *everything*; blur radius 24–32px (hurts readability + GPU) |
| **Depth / spatial layouts** | Taking over | Layered z-index, gentle parallax, perspective on hero cards | Full-page 3D that hides content or needs a beefy GPU |
| **Bento grid** | Mainstream (~45%) | Homepage feature grid, dashboards, marketing sections | Over-tiling that buries the main CTA |
| **Kinetic / variable type** | Growing | Hero headline that shifts weight on scroll; one variable font file | Kinetic type on body text (unreadable) |
| **Dark mode by default** | Mainstream | Dark-first tokens; light as the alternate | Colour flip without re-checking contrast |
| **Micro-interactions** | Mainstream (~50%) | Button press, save/bookmark toggle, form error shake, skeleton shimmer | Decorative motion with no purpose |
| **Immersive 3D / WebGL** | Award tier only | *Maybe* one light WebGL/Spline accent later | Real-time shaders, fluid sims — huge cost, tiny payoff for a listings site |
| **Brutalist / raw** | Niche | n/a for a trust product | Confusing raw with “unfinished” |
| **AI-first UI** | Growing | Later (Plus) | Fake AI features for marketing |

**Rule of thumb from the sources:** trends are *seasoning, not the main course*. The
strongest sites use them **with restraint**.

---

## 3. The real shift: native browser motion (use this first)

2026 is the year CSS replaced a large share of JS animation. Two APIs:

### 3.1 Scroll-driven animations — `animation-timeline`

Became **Baseline in October 2026** (Firefox 159 enabled it; already in
Chrome/Edge 115+ and Safari 26+). Tie a normal `@keyframes` to scroll position:

```css
/* Reading-progress bar : follows the whole page scroll */
.progress{
  position:fixed; inset:0 0 auto; height:3px;
  background:var(--accent); transform-origin:left;
  animation: grow linear both;
  animation-timeline: scroll(root block);
}
@keyframes grow{ from{ scale:0 1 } to{ scale:1 1 } }

/* Reveal on scroll : follows one element through the viewport */
@media (prefers-reduced-motion: no-preference){
  .reveal{
    animation: fade-up linear both;
    animation-timeline: view();
    animation-range: entry 0% cover 30%;
  }
  @keyframes fade-up{ from{ opacity:0; translate:0 24px } }
}
```

- `scroll()` = a scroll container’s overall progress (progress bars).
- `view()` = one element’s journey through the viewport (reveals, parallax).
- `animation-range` keywords: `entry`, `exit`, `contain`, `cover` (e.g. `entry 20% exit 80%`).
- Animate only `transform`/`opacity`/`scale`/`translate`/`rotate`/`filter`, and use
  **`linear`** easing (the scroll *is* the easing). Use `both` fill mode.

### 3.2 View Transitions API — page and state changes

- **Same-document** (SPA): wrap the DOM update.

  ```js
  if (document.startViewTransition) document.startViewTransition(() => render());
  ```

- **Cross-document** (normal multi-page site): one CSS line **on both pages** —
  works in Chromium + Safari 18.2+; Firefox is an Interop-2026 focus area. No-JS
  browsers just navigate normally.

  ```css
  @view-transition{ navigation: auto; }
  ```

- **Shared-element morphs** (thumbnail → detail): give the same element the same name.

  ```css
  /* list */ .card img{ view-transition-name: hero-42; }
  /* detail */ .detail-hero{ view-transition-name: hero-42; }
  ```

- Style with `::view-transition-old/new/group(name)`; keep durations **200–400ms**;
  don’t name hundreds of elements at once.
- **View Transition types** (`:active-view-transition-type(...)`) allow different
  motion for “next” vs “back”.

### 3.3 `@starting-style`

Lets an element animate **in from a defined start state** the moment it enters the DOM
or goes from `display:none` to visible — no JS class toggle. Perfect for dropdowns,
dialogs and toasts.

### 3.4 Container queries

Now widely supported. Component-level responsiveness (a card that adapts to *its*
container, not the viewport). Useful for bento cells and the opportunity card.

### 3.5 Support & fallbacks (non-negotiable)

- Gate scroll-driven effects in `@supports (animation-timeline: view())` or, for
  reveals, `@media (prefers-reduced-motion: no-preference)` with a **visible default**.
- Everything must be readable with **zero** animation (progressive enhancement).
- `IntersectionObserver` is still fine for **once-at-a-threshold** reveals and
  counters where CSS is awkward.

---

## 4. Motion principles (timing, easing, restraint)

- **Meaning over decoration.** Every animation answers “what changed / where am I?”.
- **Duration:** micro-feedback (button, toggle) ~120–200ms; UI transitions
  200–400ms; entrance/scroll reveals 400–700ms. Anything > 500ms for feedback feels laggy.
- **Easing:** `ease-out` / custom `cubic-bezier(.2,.7,.2,1)` for enters;
  spring physics only where it helps (menus, drag).
- **Cheap properties only:** `transform`, `opacity`, `filter`, `scale`, `translate`.
  Never animate `width`/`height`/`top`/`left`/`box-shadow` in a hot path.
- **One motion at a time** in the user’s focus. Stagger reveals (30–80ms apart), don’t
  fire everything at once.
- **Respect `prefers-reduced-motion`** everywhere:

  ```css
  @media (prefers-reduced-motion: reduce){
    *,*::before,*::after{
      animation-duration:.01ms !important; animation-iteration-count:1 !important;
      transition-duration:.01ms !important; scroll-behavior:auto !important;
    }
  }
  ```

- **Layout stability (CLS):** reserve space for animated-in elements; never let motion
  shift the page.
- **Budgets:** keep total JS < ~200 KB gzipped; hard-limit long tasks.

---

## 5. Animation libraries (2026): when native isn’t enough

| Option | Size (gz) | Best for | Notes |
|---|---|---|---|
| **Native CSS** (scroll timelines, view transitions, `@starting-style`) | 0 KB | reveals, progress, parallax, page transitions, shared-element | Baseline in 2026; start here |
| **Motion** (successor to Framer Motion) | ~34 KB (tree-shaken) | React UI state, enter/exit, layout/gesture, drag | Best default for a React app when you need JS |
| **GSAP** (+ ScrollTrigger) | ~23 KB core | complex timelines, scroll choreography, SVG morph/pin | Industry standard for “animation-is-the-product” sites; framework-agnostic; free |
| **React Spring** | ~18 KB | physics/spring feel, 3D | Good when spring realism matters |
| **AutoAnimate** | ~2 KB | trivial list/height enter-exit | Tiny; great for “add/remove item” lists |
| **Lenis / smooth-scroll** | small | weighted smooth scroll (award sites) | Can hurt a11y/perf if overdone; optional |

**Decision for TopImkon:** start **native-only** (0 KB). If a screen truly needs
enter/exit/gesture choreography, add **Motion** (logged in §18). Avoid GSAP unless we
later build a heavy storytelling landing page.

---

## 6. What award-winning sites actually do (Awwwards 2026 data)

- Scoring: **Design 40% · Usability 30% · Creativity 20% · Content 10%**, ≥18 jurors.
  A Developer Award goes to entries whose engineering score is high (~7+).
- Across 23 recent winners: **creativity scored highest, usability lowest** — i.e. the
  gap to win is *usability with craft*, not more effects.
- Winning patterns: **one strong idea carried all the way**; scroll storytelling;
  bold variable typography; text marquees; negative space; smooth section
  transitions; sound (optional).
- **Performance discipline is what separates “wow” from “slow”:** selective detail in
  3D, lazy media, coordinated HTML+WebGL, light motion on mobile, mobile fallbacks.
- Only ~5 of 12 sampled winners used Three.js — **4 used no WebGL at all**. Native
  motion + taste can win.

---

## 7. Anti-patterns to avoid

- Glass everywhere → mush; blur > 14px → unreadable; translucent text < 4.5:1 contrast.
- Motion with no job (“because it looks cool”) — the #1 note in the sources.
- Animating expensive properties / layout thrash → jank on mid-range phones.
- Blocking content behind an intro animation; no reduced-motion path.
- Heavy WebGL/Spline for a listings site the user came to *read*.
- Autoplay carousels, parallax on text, animation on body copy.
- Ignoring the 360px mobile case (our baseline) — test motion there first.

---

## 8. What we adopt for TopImkon (“Aurora”, dark-first)

1. **Native-first motion**, zero JS dependency to start:
   - `animation-timeline: view()` for section reveals and the progress bar.
   - `@view-transition{ navigation:auto }` + shared-element morph card → detail.
   - `@starting-style` for menus, sheets, toasts.
   - `IntersectionObserver` only for one-shot counters and stagger.
2. **Glass 2.0** with discipline: frosted nav + key cards over a live aurora
   background; blur 8–14px; body text always AA.
3. **Aurora backdrop** (hero + section accents): animated gradient blobs, GPU-only,
   paused in reduced-motion.
4. **Rotating search text** (owner’s idea): fade/swap, `next-intl` strings, static
   fallback, `aria-label` on the field.
5. **Micro-interactions** with purpose: press scale, save/bookmark morph, form error
   shake, skeleton shimmer, magnetic buttons on fine pointers only.
6. **Dark-first tokens**, light as alternate; semantic tokens so components never
   branch on theme.
7. **A11y + performance are the only hard walls.** Everything else is free.
8. Re-check every animation at **360px** and with **reduced-motion** before shipping.

---

## 9. Learning sources (keep learning)

**YouTube channels (why):**
- **Ben Marriott** — motion judgement: when motion adds meaning vs noise (best upgrade).
- **Flux Academy** (Ran Segall) — web design theory + Figma + freelancing.
- **DesignCourse** — design-to-code bridge; real UI builds.
- **Wes McDowell** — live “redesign” teardowns (decision-making, not just tools).
- **Satori Graphics** — software/technique, Framer.
- **Kevin Powell** / **Hyperplexed** — modern CSS + creative CSS effects.
- **Codrops (Tympanus)** — experimental CSS/JS effect tutorials.

**Inspiration galleries:** Awwwards, Godly, Land-book, Mobbin (mobile flows),
Dribbble, CSS Design Awards, The FWA. Instagram: `@awwwards`, `@godly.website`.

---

## 10. References (fetched Dec 2026)

- UIArchives — *Motion Without JavaScript: View Transitions and Scroll-Driven
  Animations in 2026* — <https://uiarchives.com/blog/view-transitions-scroll-animations-guide>
  (scroll timelines, view transitions, shared elements, reduced motion, Baseline dates)
- Launchpad Design — *Web Design Trends 2026* —
  <https://launchpad-design.co.uk/web-design-trends-2026>
  (depth layouts, bento, kinetic type, glassmorphism maturing, dark-mode systems)
- Line25 — *Web Design Trends 2026: The Definitive Guide* —
  <https://line25.com/articles/web-design-trends-2026> (trend adoption %, native-motion shift)
- Draftly — *Glassmorphism to AI-First* —
  <https://www.draftly.space/blog/industry/web-design-trends-2026-glassmorphism-to-ai-first>
  (glass 2.0: blur 8–14px, ≥4.5:1 contrast)
- Mintec / OBC Studio / CODERCOPS — View Transitions & scroll-driven guides
  (cross-document `@view-transition`, support matrix, structure)
- Annnimate / Kanopy Labs / PkgPulse — *GSAP vs Motion vs React Spring 2026*
  (bundle sizes, when to use which; Motion = Framer Motion successor)
- Hontran.dev / Digital Strategy Force / Dappasol — Awwwards 2026 winners analysis
  (judging scores, restraint, performance discipline, WebGL adoption)
- DigitalUpward / ORBIX / ProofMatcher — micro-animations, bento, accessible design
- Feedspot / Unicorn Club / Vunela — best YouTube channels for design & motion 2026

---

## 11. Deep dive — the exact looks of 2026 (recipes, not buzzwords)

Added after a second, deeper study pass (owner feedback: v1 was “too plain”). These
are the concrete patterns that make a site read as *2026 premium* instead of “generic
dark glass”.

### 11.1 The eight gradient looks defining 2026 (World of Gradients, Oct 2026)

Ranked as the defining styles: **1. Film grain everywhere · 2. Liquid chrome /
metallic sheen · 3. Aurora light on near-black · 4. Ribbed & fluted glass ·
5. Soft moody mesh · 6. Halftone / risograph · 7. Warm earthy · 8. Slow seamless
motion.** We are already on #1, #3 and #8 — they are *the* mainstream trio.
**Take:** grain over the aurora; slow motion; chrome as a text/logo accent.

### 11.2 “Aurora light on near-black” — the recipe

- Background: near-black (`#06060c`), **not** pure black, with a warm→cool aurora
  sweep. One colour family must dominate; a rainbow reads cheap.
- The aurora should be **alive**: animated blobs (CSS or one canvas), moving slowly
  (20–40 s cycles), blurred 60–100 px, `mix-blend-mode: screen` / `lighter`.
- Layer **film grain** on top (opacity ~5 %, `mix-blend-mode: overlay`) — this single
  trick removes the “flat digital gradient” feeling more than any other.
- Add a **vignette** so the edges fall into darkness and content pops.
- Keep text off the brightest part of the gradient, or add a scrim.

### 11.3 Liquid Glass (the iOS-26 look) — honest CSS recipe

Plain `backdrop-filter: blur()` = *matte* glass (2019). “Liquid” glass adds three
layers (source: internet10k, 2026):

1. `backdrop-filter: blur(12px) saturate(160%)` — the base blur.
2. An **SVG `feDisplacementMap`** (driven by low-frequency `feTurbulence`) on top →
   pixels are *refracted*, not just blurred. (GPU-heavy — use on nav/modals only.)
3. A **1 px light border** `rgba(255,255,255,.18)` + **inset highlight** + a **conic
   gradient** rim = the specular edge where light “bends” around the glass.

**Take (cheap 90 % version, no SVG filter):** `blur(16px) saturate(180%)` + an inset
top highlight + a `conic-gradient` border via `mask-composite: exclude`. This gives
the specular edge without the per-frame SVG cost. Add a **top sheen sheet**
(`linear-gradient(180deg, white 10% → transparent)`) and a **pointer spotlight**
(`radial-gradient` following `--mx/--my`) so the glass catches light as the finger
moves.

### 11.4 Kinetic & masked typography

- **Mask reveal:** wrap each line in `overflow:hidden`, inner `span` starts at
  `translateY(110%)`, slides to 0 on enter. Cheap, extremely “award-site”.
- **Kinetic type:** variable fonts animate *weight / width / slant* continuously
  (one file → thin→bold). Tie to scroll (`animation-timeline: view()`), never on body
  copy. Word-by-word rise (staggered ~80 ms) is the safe, high-impact subset.

### 11.5 Magnetic buttons — the measured spec that feels right

Arc’s download CTA is the reference (2026 teardown): **~110 px activation radius**;
the target accelerates **~55 % of the way** toward the cursor over **~160 ms** with a
`cubic-bezier` that starts slow and ends sharp; the button **scales 1 → 1.04** and its
label gains **variable-font weight** as you approach. Framer shipped it as a wrapper
(intensity 0.2–1.0, activation radius). Use on **fine pointers only**.

### 11.6 Other named 2026 micro-effects worth having

- **Text scramble / decode** on hover (Motion+ `scrambleText`; SmoothUI ~0.7 kB).
- **Spotlight cards** — a soft light tracks the pointer across a card (bento-friendly).
- **Ripple** on press (Material-ish but refined: radial, fades in ~600 ms).
- **Cursor glow** — a large soft radial that follows the pointer (desktop only).
- **Animated counters** on scroll-in (IntersectionObserver, ease-out cubic).

### 11.7 The WebGL reality check (don’t get seduced)

- Awwwards 2026 coverage claims **WebGL is now the primary rendering strategy**, with
  **~97 % WebGL 2.0 support** and **Three.js dominant (111 k★)**.
- **But** of one sampled set of 12 winners, only **~5 used Three.js and 4 used no
  WebGL at all.** Native CSS motion + taste still wins. A listings site the user came
  to *read* does not need shaders — one optional Spline/Three accent later, at most.

### 11.8 Smooth scroll — only if we accept the cost

`Lenis` (inertial wheel/touch) is the 2026 default, but it must share **one RAF loop**
with any other animation ticker or the two fight. Trade-off: nicer feel vs. an extra
client component + a11y care. **Decision:** skip for MVP; the native `scroll-behavior`
+ CSS timelines are enough. Revisit only if the owner asks for the “expensive” feel.

## 12. Colour — 2026 palette research + our 7 candidates

Owner feedback: the v1/v2 palette was “almost invisible”. Colour is the first thing
to get right. Below is the researched 2026 colour landscape, then the seven complete
dark-first palettes we built into the **Palette Lab** (`docs/proto/palette.html`).

### 12.1 What 2026 colour actually looks like (sources below)

- **Two forces.** Calm **restraint** (AI/SaaS wanting to look serious) vs neon
  **rebellion** (Y2K dopamine, neo-brutalism). Winning sites pick one as the base and
  borrow *one* accent move from the other — exactly our plan.
- **Pantone Colour of the Year 2026 = “Cloud Dancer” `#F0EEE9`** — an off-white; the
  first white ever chosen. Signal: warm neutrals, less glare, typography breathes.
- **WGSN + Coloro Colour of the Year 2026 = “Transformative Teal”** — a hopeful
  blue-green. Very relevant to an education/opportunity brand (growth, calm, trust).
- **“Ambient mesh gradients” are the 2026 gradient language:** smoky, layered, soft —
  gradients doing the job of *studio lighting*, not decoration. (This is our aurora.)
- Other named 2026 directions: **Digital Lavender** (soft-tech pastels), **Neo Earth
  Tones** (mocha, clay, olive, sandstone — refined, not rustic), **Y2K Dopamine**
  (electric blue, hot-pink accents), **Neo-Brutalism** (hot pink + safety orange).
- Common 2026 trend codes seen across galleries: Raisin `#1D1D1D`, Mocha `#A47864`,
  Chili `#B3001B`, Transformative Teal family `#0F5C63 / #2A8A8C / #9FD3CF`.
- **Accessibility is law now** (European Accessibility Act): low-contrast grey
  (`#999999`) is a liability. Build AA/AAA into the tokens from the start.

### 12.2 Design rules we will follow for colour

1. **One dominant family**, plus 3–4 *analogous* (neighbouring) accents, plus at most
   **one contrasting “pop”** reserved for the CTA and deadlines. A rainbow reads cheap.
2. Near-black base (`#04060b`–`#0e0704`), **never** pure black — it lets the aurora
   glow instead of fighting it.
3. Text is always **AA on the base** (verified live in the Lab, not by eye).
4. The “chrome” gradient (white-tinted sweep) is a **decorative** accent for headlines
   and the logo only — never for body text.
5. Dark-first; a light theme can come later from the same seven-family structure.

### 12.3 The seven candidate palettes (full specs in `docs/proto/palette.html`)

| # | Name (UZ) | Base | Accents | Pop | Mood / why |
|---|---|---|---|---|---|
| 1 | **Aurora Borealis** (Shimoliy shafaq) | `#06060c` | `#7c6bff` `#4d8dff` `#3be6cd` `#22b8ff` | `#ff6fb5` | Cold analogous violet→blue→aqua. Safe, “tech”, distinct. |
| 2 | **Transformative Teal** (Yashilkök 2026) | `#03110f` | `#2ee6c0` `#22b8a8` `#4dd0e1` `#1f8f86` | `#ffb86b` | WGSN 2026 colour; calm, growth, hope. |
| 3 | **Digital Lavender** (Raqamli lavanda) | `#0a0813` | `#b8a7e0` `#8e6bff` `#ff9ecb` `#6e5baa` | `#7ef0d0` | Soft-tech; human, emotional, wellness/education. |
| 4 | **Neon Nebula** (Neon tumanlik) | `#07060f` | `#5b3df5` `#8e6bff` `#22d3ee` `#ff4fb0` | `#ffd166` | Y2K dopamine; boldest, most social-shareable. |
| 5 | **Solar Ember** (Quyosh choğı) | `#0e0704` | `#ff9a3c` `#ff6b6b` `#ffb86b` `#ff5c8a` | `#4dd0e1` | Warm, brave, totally different from competitors. |
| 6 | **Acid Circuit** (Kislota sxema) | `#040b08` | `#bef62f` `#7dffb0` `#2ee6c0` `#a8ff60` | `#ff6fb5` | Most “2026-tech”; lime+teal, neo-brutalist energy. |
| 7 | **Mono + Accent** (Neytral + 1 aksent) | `#0b0b0e` | `#d9d4c7` `#c9a58b` `#e8d9cb` `#8d8780` | `#5b3df5` | Cloud-Dancer restraint + mocha; editorial, premium. |

**Open question for the owner:** which family? (My recommendation: **#1 Aurora
Borealis** as the base, with **#2 Transformative Teal** as the strongest alternative
— it is literally the 2026 colour of the year and fits “opportunity/growth”.) The
Palette Lab shows each one on a live hero with real contrast numbers.

### 12.4 Palette sources (fetched Dec 2026)

- Color Picker Web — *Web Design Color Trends 2026: 6 Palettes With HEX Codes* —
  <https://www.colorpickerweb.com/web-design-color-trends-2026/>
  (Cloud Dancer, Digital Lavender, neo-brutalism, neo earth tones, Y2K dopamine,
  ambient mesh gradients, accessibility-as-law; exact hex codes)
- ColorSwoop — *2026 Color Trends & Palettes (52)* —
  <https://colorswoop.com/palettes/2026/> (Cloud Dancer, Transformative Teal, mocha,
  butter yellow, cherry red; `#1D1D1D`, `#A47864`, `#B3001B`, teal family)
- World of Gradients — *Gradient design trends 2026* —
  <https://worldofgradients.com/guides/gradient-design-trends-2026> (the eight
  gradient looks; aurora on near-black; film grain; slow seamless motion)

### 12.5 Backlog — signature “creative moments” (the owner's ask)

Not just basic reveals. Candidate *signature* interactions to build next (each must
still be meaningful, fast, and reduced-motion-safe):

1. **Sign-up “unlock” (owner's idea):** on first sign-up, a magnifying-lens sweeps
   across the screen; only where it passes does the blurred/dim site snap into sharp
   focus — literally “unlocking” the site. The lens is a masked circular reveal
   (`clip-path` / a radial mask) driven by pointer/auto-path, with a chromatic edge.
2. **Search “materialise”:** results condense out of the aurora (blur→sharp + rise).
3. **Deadline beacon:** a nearby deadline pulses a soft ring like a lighthouse.
4. **Save/favourite flight:** the card flies into the bookmark icon (shared-element /
   `view-transition-name` morph).
5. **Country hop:** changing a country filter re-tints the aurora to that region.
6. **Cold-start ignition:** first visit, the aurora ignites from the pointer point.

## 13. LOCKED decisions (owner-approved) — 2026-12-04

- **Palette = #1 “Aurora Borealis”** (Shimoliy shafaq). Base `#06060c`; accents
  `#7c6bff` `#4d8dff` `#3be6cd` `#22b8ff`; pop `#ff6fb5`. Cold analogous family.
  Owner first saw it in `docs/proto/palette.html`.
- **Aurora look = real curtains, not blobs.** Owner chose the **liveliest / brightest**
  intensity. Canonical preset (“vivid”): `n:5, halfw:0.16, amp:0.05, h:0.52, a:0.72,
  spd:0.13, stri:44, glow:0.75`. Vertical curtains + striations + bright lower edge,
  teal → blue → violet/pink. Reference: `docs/proto/aurora-real.html`.
- **Aurora rendering technique** (port to production later): small offscreen canvas
  painted in `lighter` blend with white alpha masks, then one `source-in` pass pours a
  vertical aurora gradient; upscale smoothed. ~40 fps cap, pause on hidden, freeze
  to one still under reduced-motion. 0 KB libraries.
- **Signature “Unlock” moment = BUILT** (`docs/proto/unlock.html`). First sign-up
  shows a frosted, dimmed “locked” veil; a magnifying-lens sweeper accumulates melted
  windows (destination-out on a holes canvas), draws a chromatic refraction rim +
  progress ring, and completes with a global melt / focus-pull / light burst, then a
  green “unlocked” chip. Auto-tour snakes the screen; the user can also drag. Keyboard
  “Hoziroq ochish” skip is present; reduced-motion → a single calm fade. Owner-approved
  as the level of creativity wanted.

## 14. Next step

Turn sections 8 + 11 + 12 + 13 into **`DESIGN.md` v3** (brand, tokens, motion system,
aurora engine spec), then build the **signature-moment** prototype (start: the
sign-up “unlock” in §12.5) and the `dev/proto` clickable site. Log the direction
change in `PROJECT_SPEC.md` §18.

## 15. Background pivot + checkpoint — 2026-12-05 (pause)

**Owner feedback on the aurora background:** the full-screen canvas aurora “looked
muddy/ugly” (“yog‘dumi ishqilib”). Rejected as the **page background**. Direction
changed to two clearly separate roles:

- **Star sky = the main site background.** Deep night, twinkling stars, **real
  constellations** (Katta Ayiq / Ursa Major, Kichik Ayiq / Ursa Minor, Kassiopeya),
  occasional **shooting stars**, soft **Milky Way** band.
- **Wind + trees = a SEPARATE variant** (another page or a hero section), *not* the
  main background: a dusk grove with **realistic** silhouette trees.

**Prototype:** `docs/proto/bg-lab.html` — one page, three switchable scenes on a live
hero (tab buttons): **A) Yulduzlar va turkumlar**, **B) Shabada va daraxtlar**,
**C) Nafis shafaq** (a crisp thin aurora *ribbon* high in the sky — kept as the refined
aurora alternative to the muddy wash). Verified: 0 console errors, no horizontal
overflow, reduced-motion → one still frame, paused on hidden tab, 0 KB libraries.

**Tree engine (rewritten after owner said they “don’t look like trees”):**
- Deciduous trees are built by **true recursive branching** (trunk → limbs → twigs →
  leaf clusters), 2–3 children per node, depth 5, normalised by height.
- Conifers are **tapered trunks + layered drooping whorls** (cone silhouette).
- Sway is a **whole-tree cantilever**: horizontal displacement is a function of branch
  height only, so limbs never tear apart; each tree has its own phase.
- Scene extras: sunset afterglow, a **moon**, inter-layer **mist**, **grass tufts**,
  drifting leaves, fireflies, gust streaks.
- Verified: ~70% dark (tree) pixels in the skyline band, no errors.

**Still open / next session picks up here:**
1. Owner to confirm: does the tree look realistic now? More/taller trees, slower sway?
2. Confirm the role split: **star sky = main background**, **trees = separate variant**.
3. Then write **`DESIGN.md` v3** (brand, tokens, motion system, chosen background
   engine spec) and port to real Next.js components.
4. Signature moments still queued from §12.5 (unlock is built; search materialise,
   deadline beacon, save flight, country hop, cold-start ignition).
5. Later: Google OAuth confirmation, Search Console (Cloudflare TXT + sitemap),
   the 3 questionable listings, and the active/inactive listing split.

**Uncommitted artefacts (intentional, work paused):** `animationdsgn.md`,
`docs/proto/bg-lab.html`, `docs/proto/unlock.html`, `docs/proto/aurora-real.html`,
`docs/proto/palette.html`, `docs/proto/aurora-v2.html`, `docs/proto/aurora-concept.html`.

## 15.b Main-screen star background — `docs/proto/stars.html` (2026-12-05)

Owner's brief: *"qop-qorong'i tun. juda uzoqdagi mitti yulduzlar va bazida uchib
uchib turishini. real."* Built as the **single-page (bosh ekran) background**, standalone.

What it does: pitch-dark `#000003` base (+ faint airglow, vignette, film grain); stars in
**three real tiers** — ~62% tiny, ~28% mid, ~10% bright — so the field has genuine
variety (not uniform blobs); **real star colours by temperature** (blue-white → white →
yellow → orange); **slow visible twinkle**; the sky **drifts slowly forever**; bright
stars **sparkle** now and then; **meteors** with a bright head + long fading train that
visibly cross the screen (every ~2–6 s; ~40% are bigger). Controls: meteors on/off,
↻ regenerate, and a hide-UI button/key (**H**, Esc to restore). **No Milky Way band** —
owner rejected it.

Quality pass 2026-12-05 (owner: “stars look ugly and a bit big”): small stars are now
**anti-aliased round points** (pre-rendered `POINT` sprites — no more hard `fillRect`
squares) drawn at ~2–4 px, and bright stars are a **soft coloured halo + a crisp core**
(with a rare sparkle) instead of one big fuzzy blob. Bigger star-count, gentler sizes.
Owner feedback fixed earlier the same day: stars were uniform (→ tiers) and meteors never
crossed (a sign/angle bug made every meteor fly straight off-screen → real direction math).

Performance: one canvas, **0 KB libraries**, ~40 fps cap, pre-rendered point/glow/bright
sprites (no per-frame gradients for stars), paused when hidden, **frozen to one still
frame** under reduced-motion. Verified: 0 console errors, no overflow, avg luminance
≈ 2.7/255 (genuinely dark), meteors fire and cross on cue.

**This is the chosen main-screen background** unless the owner says otherwise. The next
session folds it into `DESIGN.md` v3 as the page background engine.

## 16. Integration rule — “fan-made” first, integration LAST (owner, 2026-12-05)

**Owner decision:** this new design is a **standalone, “fan-made” concept** for now.
It is **not mixed into the real site**. Work lives only in `docs/proto/` (self-contained
HTML) + this research file. The **real TopImkon codebase stays exactly as it is** until
the very end, when we switch the site over to it in one deliberate step.

Consequences (binding):
1. **No edits to `src/`** for the new look while this is “fan-made”. No tokens, no
   components, no `DESIGN.md` v3 rewrite of the live system yet.
2. Prototypes stay **standalone files** in `docs/proto/` (no build step, no imports
   from `src/`), so they can never leak into the running app.
3. `PROGRESS.md` still tracks the real project (Stages 1-12). The design track is
   described here and in the redesign block at the top of `PROGRESS.md`.
4. The switch happens **once, at the end**, and by then `DESIGN.md` v3 + the token /
   contrast rework are written together with the component port.
