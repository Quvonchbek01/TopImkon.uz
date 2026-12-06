import { ImageResponse } from 'next/og';

import { TOKENS } from '@/lib/design/tokens';

/**
 * The default social card (Stage 11): white background, blue accent and the
 * wordmark in ink, as DESIGN.md v3 section 7 prescribes. Drawn with `next/og`
 * (no image asset, no external font) and coloured from the design tokens, so no
 * raw hex lives in this file.
 */

export const alt = 'TopImkon — scholarships and opportunities in one place';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const LIGHT = TOKENS.light;
const PAGE = LIGHT['--page'];
const INK = LIGHT['--ink-900'];
const MUTED = LIGHT['--ink-600'];
const BRAND = LIGHT['--brand-900'];
const ON_BRAND = LIGHT['--primary-foreground'];

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: PAGE,
        padding: 72,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 18,
            backgroundColor: BRAND,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 48,
            color: ON_BRAND,
          }}
        >
          ↗
        </div>
        <div style={{ fontSize: 44, fontWeight: 800, color: INK }}>TopImkon</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ fontSize: 64, fontWeight: 800, color: INK, lineHeight: 1.12 }}>
          Scholarships, internships and opportunities in one place
        </div>
        <div style={{ fontSize: 30, color: MUTED }}>For students from Uzbekistan · topimkon.uz</div>
      </div>

      <div style={{ height: 10, width: 220, borderRadius: 999, backgroundColor: BRAND }} />
    </div>,
    size,
  );
}
