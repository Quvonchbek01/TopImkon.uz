'use client';

import { useEffect, useRef } from 'react';

/**
 * Themed atmospheric backdrop (animationdsgn.md §11.2 / §15.b).
 *
 * Two skies share one canvas so both themes feel alive (owner, 2026-12-06):
 *  - dark (the default): a deep blue night with slow drifting aurora light,
 *    three tiers of stars with twinkle, and occasional meteors.
 *  - light: a pale blue morning with gently falling snow and soft orbs.
 *
 * Rules kept from the `docs/proto/stars.html` prototype: pre-rendered sprites
 * (no per-frame gradients), device-pixel-ratio capped at 1.6, pixels capped at
 * 3.2M, ~30 fps cap, paused when the tab is hidden, frozen to a single still
 * frame under `prefers-reduced-motion`. No libraries.
 *
 * Only `rgb()`/`rgba()` literals are used here; raw hex stays in `tokens.css`
 * so the "no raw hex in .tsx" test stays green.
 */

type Rgb = readonly [number, number, number];
type Star = {
  x: number;
  y: number;
  b: number;
  tier: number;
  c: number;
  ph: number;
  ts: number;
  ta: number;
  s: number;
  dx: number;
  dy: number;
  spNext: number;
  spark: number;
};
type Meteor = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  ttl: number;
  len: number;
  mag: number;
  w: number;
};
type Blob = {
  x: number;
  y: number;
  r: number;
  drift: number;
  ph: number;
  ts: number;
  a: number;
  c: number;
};
type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  sw: number;
  ph: number;
  ts: number;
  a: number;
};

/** Real star colours by temperature (O/B → M). */
const COLORS: readonly Rgb[] = [
  [170, 191, 255],
  [202, 215, 255],
  [248, 247, 255],
  [255, 244, 232],
  [255, 210, 161],
  [255, 181, 107],
];
const C_WEIGHT = [0.06, 0.16, 0.22, 0.28, 0.2, 0.08];

/** Aurora blob tints: blue, violet, cyan and green — quiet and varied. */
const DARK_BLOBS: readonly Rgb[] = [
  [54, 100, 206],
  [96, 74, 208],
  [34, 124, 190],
  [46, 160, 134],
];
/** Light-theme drifting orbs: airy, desaturated blues (kept faint). */
const LIGHT_ORBS: readonly Rgb[] = [
  [150, 182, 245],
  [176, 198, 250],
  [140, 194, 238],
];

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(color: Rgb, alpha: number): string {
  return `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
}

export function SkyBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const context = canvasEl.getContext('2d');
    if (!context) return;
    // Annotated so the hoisted helpers below can use them without re-narrowing.
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = context;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --- Pre-rendered sprites ------------------------------------------------
    // Soft round sprite used for aurora blobs, orbs and snowflakes.
    function makeSoft(col: Rgb, inner: number, edge = 0): HTMLCanvasElement {
      const s = 128;
      const c = document.createElement('canvas');
      c.width = s;
      c.height = s;
      const x = c.getContext('2d');
      if (!x) return c;
      const h = s / 2;
      const g = x.createRadialGradient(h, h, 0, h, h, h);
      g.addColorStop(0, rgba(col, inner));
      g.addColorStop(0.55, rgba(col, inner * 0.4));
      g.addColorStop(1, rgba(col, edge));
      x.fillStyle = g;
      x.beginPath();
      x.arc(h, h, h, 0, Math.PI * 2);
      x.fill();
      return c;
    }

    // Small anti-aliased point of light — stars never look like squares.
    function makePoint(col: Rgb): HTMLCanvasElement {
      const s = 32;
      const c = document.createElement('canvas');
      c.width = s;
      c.height = s;
      const x = c.getContext('2d');
      if (!x) return c;
      const h = s / 2;
      const g = x.createRadialGradient(h, h, 0, h, h, h);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.3, rgba(col, 0.96));
      g.addColorStop(0.58, rgba(col, 0.34));
      g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g;
      x.beginPath();
      x.arc(h, h, h, 0, Math.PI * 2);
      x.fill();
      return c;
    }

    function makeBright(col: Rgb): HTMLCanvasElement {
      const s = 128;
      const c = document.createElement('canvas');
      c.width = s;
      c.height = s;
      const x = c.getContext('2d');
      if (!x) return c;
      const h = s / 2;
      const g = x.createRadialGradient(h, h, 0, h, h, h);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.05, rgba(col, 0.9));
      g.addColorStop(0.16, rgba(col, 0.32));
      g.addColorStop(0.42, rgba(col, 0.09));
      g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g;
      x.beginPath();
      x.arc(h, h, h, 0, Math.PI * 2);
      x.fill();
      // Thin, tapered 4-point flare (two slim diamonds) for the bright tier.
      x.globalCompositeOperation = 'lighter';
      const spike = (len: number, wid: number) => {
        x.beginPath();
        x.moveTo(h, h - len);
        x.lineTo(h + wid, h);
        x.lineTo(h, h + len);
        x.lineTo(h - wid, h);
        x.closePath();
        x.fill();
        x.beginPath();
        x.moveTo(h - len, h);
        x.lineTo(h, h - wid);
        x.lineTo(h + len, h);
        x.lineTo(h, h + wid);
        x.closePath();
        x.fill();
      };
      const fg = x.createLinearGradient(h, h - h, h, h);
      fg.addColorStop(0, rgba(col, 0));
      fg.addColorStop(0.5, rgba(col, 0.55));
      fg.addColorStop(1, rgba(col, 0));
      x.fillStyle = fg;
      spike(h * 0.92, 1.1);
      x.fillStyle = rgba(col, 0.5);
      spike(h * 0.55, 0.8);
      return c;
    }

    const POINT = COLORS.map(makePoint);
    const BRIGHT = COLORS.map(makeBright);
    const GLOW = makeSoft([255, 255, 255], 0.95);
    const BLOB = DARK_BLOBS.map((c) => makeSoft(c, 0.62));
    const ORB = LIGHT_ORBS.map((c) => makeSoft(c, 0.4));
    const SNOW = makeSoft([255, 255, 255], 1);

    function pickColor(r: () => number): number {
      const x = r();
      let acc = 0;
      for (let i = 0; i < C_WEIGHT.length; i++) {
        acc += C_WEIGHT[i] ?? 0;
        if (x < acc) return i;
      }
      return 2;
    }

    let W = 0;
    let H = 0;
    let DPR = 1;
    let field: Star[] = [];
    let blobs: Blob[] = [];
    let flakes: Flake[] = [];
    const meteors: Meteor[] = [];
    let nextMeteor = 0;
    let gen = 0;
    const rnd = mulberry32(777);
    let t0 = 0;
    let last = 0;
    let acc = 0;

    function buildField(): void {
      gen += 1;
      const r = mulberry32(20261205 + gen * 2654435761);
      field = [];
      const n = Math.max(340, Math.min(1500, Math.round((1000 * (W * H)) / (1440 * 900))));
      for (let i = 0; i < n; i++) {
        const t = r();
        const tier = t < 0.62 ? 0 : t < 0.9 ? 1 : 2;
        let b: number;
        if (tier === 0) b = 0.1 + r() * 0.35;
        else if (tier === 1) b = 0.45 + r() * 0.35;
        else b = 0.8 + r() * 0.2;
        const cc = tier === 2 ? pickColor(r) : r() < 0.7 ? 2 : pickColor(r);
        field.push({
          x: r(),
          y: r(),
          b,
          tier,
          c: cc,
          ph: r() * Math.PI * 2,
          ts: 0.5 + r() * 1.3,
          ta: tier === 0 ? 0.34 + r() * 0.3 : tier === 1 ? 0.44 + r() * 0.3 : 0.52 + r() * 0.3,
          s: tier === 0 ? 0.6 + r() * 0.5 : tier === 1 ? 1.1 + r() * 0.7 : 1.8 + r() * 1.4,
          dx: 0.0008 + r() * 0.0022,
          dy: (r() - 0.5) * 0.001,
          spNext: 10 + r() * 40,
          spark: 0,
        });
      }

      // Aurora blobs: a few very large, very soft, slow lights.
      blobs = [];
      const bn = 4;
      for (let i = 0; i < bn; i++) {
        blobs.push({
          x: r(),
          y: 0.08 + r() * 0.62,
          r: 0.55 + r() * 0.95,
          drift: 0.004 + r() * 0.01,
          ph: r() * Math.PI * 2,
          ts: 0.05 + r() * 0.12,
          a: 0.08 + r() * 0.08,
          c: i % DARK_BLOBS.length,
        });
      }

      // Snow: many soft flakes drifting down with a gentle sway. The light
      // theme needs them bright and dense to read as snow, not dust.
      flakes = [];
      const fn = Math.max(140, Math.min(320, Math.round((250 * (W * H)) / (1440 * 900))));
      for (let i = 0; i < fn; i++) {
        const depth = r();
        flakes.push({
          x: r(),
          y: r(),
          r: 2.5 + depth * 12,
          vy: 0.018 + depth * 0.038,
          sw: 0.006 + depth * 0.02,
          ph: r() * Math.PI * 2,
          ts: 0.3 + r() * 0.9,
          a: 0.55 + depth * 0.45,
        });
      }

      nextMeteor = 0.6 + r() * 3;
    }

    function resize(): void {
      DPR = Math.min(window.devicePixelRatio || 1, 1.6);
      let w = Math.round(window.innerWidth * DPR);
      let h = Math.round(window.innerHeight * DPR);
      const maxPx = 3.2e6;
      if (w * h > maxPx) {
        const k = Math.sqrt(maxPx / (w * h));
        w = Math.round(w * k);
        h = Math.round(h * k);
      }
      // Mobile browsers fire `resize` when the address bar or the on-screen
      // keyboard changes the viewport height. Rebuilding the field on every such
      // change re-randomises every star and snowflake, so the whole sky visibly
      // jumps while scrolling. Positions are normalised (0..1), so a height-only
      // change needs no rebuild; rebuild only on the first run or a real width
      // change (for example device rotation).
      const rebuild = field.length === 0 || Math.abs(w - W) > W * 0.12;

      W = w;
      H = h;
      canvas.width = W;
      canvas.height = H;
      if (rebuild) buildField();
    }

    function drawBackdrop(): void {
      if (dark) {
        // Near-black night (owner: a clean dark blue OR a true dark, never the
        // muddy middle). Cards are a clear navy step above this, so buttons
        // never read as black holes.
        ctx.fillStyle = 'rgb(6,8,16)';
        ctx.fillRect(0, 0, W, H);

        const top = ctx.createRadialGradient(W * 0.5, -H * 0.15, 0, W * 0.5, -H * 0.15, H * 1.15);
        top.addColorStop(0, 'rgba(44,86,180,0.14)');
        top.addColorStop(0.4, 'rgba(26,54,124,0.08)');
        top.addColorStop(1, 'rgba(6,8,16,0)');
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, W, H);

        // A faint violet bloom low-right and a cool glow low-left: two quiet
        // hues that stop the night from reading as one flat sheet.
        const violet = ctx.createRadialGradient(W, H * 0.92, 0, W, H * 0.92, H * 0.78);
        violet.addColorStop(0, 'rgba(98,60,152,0.08)');
        violet.addColorStop(1, 'rgba(6,8,16,0)');
        ctx.fillStyle = violet;
        ctx.fillRect(0, 0, W, H);

        const low = ctx.createLinearGradient(0, H * 0.42, 0, H);
        low.addColorStop(0, 'rgba(22,44,108,0)');
        low.addColorStop(1, 'rgba(28,58,132,0.09)');
        ctx.fillStyle = low;
        ctx.fillRect(0, 0, W, H);
      } else {
        // Snow sky: a cool, slightly deeper morning blue so white flakes read
        // as snow instead of disappearing into a pale page.
        ctx.fillStyle = 'rgb(213,227,248)';
        ctx.fillRect(0, 0, W, H);

        const top = ctx.createRadialGradient(W * 0.5, -H * 0.14, 0, W * 0.5, -H * 0.14, H * 1.1);
        top.addColorStop(0, 'rgba(104,146,232,0.55)');
        top.addColorStop(0.42, 'rgba(158,188,242,0.3)');
        top.addColorStop(1, 'rgba(213,227,248,0)');
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, W, H);

        // Snowy ground haze at the bottom.
        const low = ctx.createLinearGradient(0, H * 0.42, 0, H);
        low.addColorStop(0, 'rgba(244,249,255,0)');
        low.addColorStop(1, 'rgba(250,253,255,0.7)');
        ctx.fillStyle = low;
        ctx.fillRect(0, 0, W, H);
      }
    }

    function drawAurora(dt: number): void {
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        if (!b) continue;
        if (!reduce) {
          b.ph += dt * b.ts;
          b.x += b.drift * dt;
          if (b.x > 1.25) b.x -= 1.5;
        }
        const px = b.x + Math.sin(b.ph) * 0.06;
        const py = b.y + Math.cos(b.ph * 0.7) * 0.04;
        const size = b.r * W * 1.5;
        ctx.globalAlpha = b.a;
        ctx.drawImage(BLOB[b.c]!, px * W - size / 2, py * H - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    }

    function drawStars(t: number, dt: number): void {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < field.length; i++) {
        const s = field[i];
        if (!s) continue;

        if (!reduce) {
          s.x += s.dx * dt;
          s.y += s.dy * dt;
          if (s.x > 1.02) s.x -= 1.04;
          if (s.y > 1.02) s.y -= 1.04;
          if (s.y < -0.02) s.y += 1.04;
          if (s.tier === 2) {
            s.spNext -= dt;
            if (s.spNext <= 0) {
              s.spNext = 16 + rnd() * 44;
              s.spark = 1;
            }
            if (s.spark > 0) {
              s.spark -= dt * 1.1;
              if (s.spark < 0) s.spark = 0;
            }
          }
        }

        let x = s.x;
        if (x > 1.02) x -= 1.04;
        const tw = reduce ? 1 : 0.7 + 0.3 * Math.sin(t * s.ts + s.ph);
        const twClamped = tw < 0 ? 0 : tw;
        let al = (0.36 + 0.72 * s.b) * (reduce ? 1 : 1 - s.ta + s.ta * twClamped);

        if (s.tier === 2) {
          al += s.spark * 0.7;
          if (al <= 0.02) continue;
          const glow = s.s * DPR * (2.4 + s.spark * 1.4);
          ctx.globalAlpha = al > 1 ? 1 : al;
          ctx.drawImage(BRIGHT[s.c]!, x * W - glow / 2, s.y * H - glow / 2, glow, glow);
          const core = s.s * DPR * 2;
          ctx.globalAlpha = al > 1 ? 1 : Math.min(1, al + 0.15);
          ctx.drawImage(POINT[s.c]!, x * W - core / 2, s.y * H - core / 2, core, core);
        } else {
          if (al <= 0.04) continue;
          const d = Math.max(2.05, s.s * DPR * 2.7);
          ctx.globalAlpha = al > 1 ? 1 : al;
          ctx.drawImage(POINT[s.c]!, x * W - d / 2, s.y * H - d / 2, d, d);
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawMeteors(dt: number): void {
      nextMeteor -= dt;
      if (nextMeteor <= 0) {
        nextMeteor = 1.8 + rnd() * 4.5;
        const fromLeft = rnd() < 0.5;
        const dir = fromLeft ? 1 : -1;
        const theta = 0.45 + rnd() * 0.4; // 26°..49° below horizontal
        const big = rnd() < 0.4;
        // Speed is one length unit per second, scaled by the LONGER screen edge
        // so the streak travels the same visual distance on a tall phone as on a
        // wide desktop. `vx`/`vy` then share that unit, so the on-screen angle is
        // exactly `theta` (previously `vy` was scaled by width only, which made
        // meteors look almost horizontal on portrait screens).
        const speed = (0.95 + rnd() * 0.6) * Math.max(W, H) * 0.9;
        meteors.push({
          x: (fromLeft ? -0.1 : 1.1) * W,
          y: (0.02 + rnd() * 0.42) * H,
          vx: dir * Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed,
          life: 0,
          ttl: 1.2 + rnd() * 1.1,
          len: (big ? 0.22 : 0.14) + rnd() * 0.1,
          mag: (big ? 1.2 : 0.85) + rnd() * 0.4,
          w: big ? 3 : 2,
        });
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if (!m) continue;
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.life > m.ttl) {
          meteors.splice(i, 1);
          continue;
        }
        const p = m.life / m.ttl;
        let fade = Math.sin(Math.min(1, p * 1.05) * Math.PI);
        if (fade < 0) fade = 0;
        const hyp = Math.hypot(m.vx, m.vy) || 1;
        const tail = m.len * Math.max(W, H);
        const tx = m.x - (m.vx / hyp) * tail;
        const ty = m.y - (m.vy / hyp) * tail;
        const grd = ctx.createLinearGradient(tx, ty, m.x, m.y);
        grd.addColorStop(0, 'rgba(170,200,255,0)');
        grd.addColorStop(0.5, `rgba(200,225,255,${(0.35 * m.mag * fade).toFixed(3)})`);
        grd.addColorStop(1, `rgba(255,255,255,${(0.99 * fade).toFixed(3)})`);
        ctx.strokeStyle = grd;
        ctx.lineWidth = m.w * DPR;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        const hs = 20 * DPR * m.mag;
        ctx.globalAlpha = Math.min(1, 0.99 * fade);
        ctx.drawImage(GLOW, m.x - hs / 2, m.y - hs / 2, hs, hs);
        ctx.globalAlpha = 1;
      }
    }

    function drawOrbs(dt: number): void {
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        if (!b) continue;
        if (!reduce) {
          b.ph += dt * b.ts;
        }
        const px = b.x + Math.sin(b.ph * 0.8) * 0.05;
        const py = b.y * 0.9 + Math.cos(b.ph * 0.6) * 0.05;
        const size = b.r * W * 1.35;
        ctx.globalAlpha = b.a * 0.28;
        ctx.drawImage(
          ORB[b.c % LIGHT_ORBS.length]!,
          px * W - size / 2,
          py * H - size / 2,
          size,
          size,
        );
      }
      ctx.globalAlpha = 1;
    }

    function drawSnow(dt: number): void {
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!f) continue;
        if (!reduce) {
          f.y += f.vy * dt;
          f.ph += dt * f.ts;
          if (f.y > 1.06) {
            f.y = -0.06;
            f.x = rnd();
          }
        }
        const px = f.x + Math.sin(f.ph) * f.sw;
        const d = f.r * DPR * 1.8;
        ctx.globalAlpha = f.a * (reduce ? 1 : 0.85 + 0.15 * Math.sin(f.ph * 1.7));
        ctx.drawImage(SNOW, px * W - d / 2, f.y * H - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    }

    function draw(t: number, dt: number): void {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawBackdrop();

      if (dark) {
        drawAurora(dt);
        drawStars(t, dt);
        if (!reduce) drawMeteors(dt);
      } else {
        drawOrbs(dt);
        drawSnow(dt);
      }

      ctx.globalCompositeOperation = 'source-over';
    }

    let rafId = 0;
    let animating = false;
    let visible = !document.hidden;
    let dark = document.documentElement.dataset.theme !== 'light';

    function loop(now: number): void {
      if (!animating) return;
      if (!t0) t0 = now;
      const dt = Math.min(0.06, (now - (last || now)) / 1000);
      last = now;
      acc += dt;
      if (acc >= 1 / 30) {
        draw((now - t0) / 1000, acc);
        acc = 0;
      }
      rafId = requestAnimationFrame(loop);
    }

    function start(): void {
      if (animating) return;
      animating = true;
      last = 0;
      rafId = requestAnimationFrame(loop);
    }

    function stop(): void {
      animating = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }

    function sync(): void {
      if (reduce) {
        draw(9.3, 0.016);
        return;
      }
      if (visible) start();
      else stop();
    }

    const onVisibility = () => {
      visible = !document.hidden;
      sync();
    };
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        sync();
      }, 180);
    };
    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme !== 'light';
      // Redraw in the new palette; do NOT rebuild the field, or the sky would
      // re-randomise every time the theme is toggled.
      sync();
    });

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    resize();
    sync();

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(resizeTimer);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <div
      className="sky-root pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
      data-testid="sky-background"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="sky-grain absolute inset-0" />
      <div className="sky-vignette absolute inset-0" />
    </div>
  );
}
