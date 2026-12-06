/**
 * Machine-readable mirror of `src/styles/tokens.css` (DESIGN.md v3). The dark
 * theme is the default; the light theme is the alternate. `/dev/design` and
 * `tests/contrast.test.ts` use this table, and the test fails if this file and
 * the CSS drift apart.
 *
 * Palette: "Midnight & Aurora" (2026-12-06) — deep indigo base with violet,
 * cyan, amber, rose and green accents. Green was re-allowed by the owner on
 * 2026-12-06 ("yashil ham mumkin"), replacing the old no-green rule.
 *
 * Values are the final computed colours; the CSS may express them through a
 * `var()` chain.
 */

export type ThemeName = 'light' | 'dark';

export type TokenMap = Record<string, string>;

const LIGHT_TOKENS: TokenMap = {
  '--brand-900': '#4338ca',
  '--brand-800': '#3730a3',
  '--brand-700': '#4338ca',
  '--brand-500': '#6366f1',
  '--brand-300': '#a5b4fc',
  '--brand-100': '#e0e7ff',
  '--brand-50': '#eef0ff',
  '--ink-900': '#14162b',
  '--ink-600': '#59607a',
  '--line': '#e3e6f0',
  '--page': '#f6f7fb',
  '--surface': '#ffffff',

  '--violet-600': '#6b21a8',
  '--violet-100': '#f3e8ff',
  '--cyan-700': '#0c6a8f',
  '--cyan-100': '#dcf4ff',
  '--amber-700': '#8a5300',
  '--amber-100': '#fff1d6',
  '--rose-600': '#b01545',
  '--rose-100': '#ffe3e9',
  '--green-600': '#166534',
  '--green-100': '#dcfce7',
  '--teal-700': '#0b5a52',
  '--teal-100': '#d6f5ef',
  '--berry-600': '#b01545',
  '--berry-100': '#ffe3e9',

  '--background': '#f6f7fb',
  '--foreground': '#14162b',
  '--card': '#ffffff',
  '--card-foreground': '#14162b',
  '--surface-raised': '#ffffff',
  '--popover': '#ffffff',
  '--popover-foreground': '#14162b',
  '--muted': '#eef0ff',
  '--muted-foreground': '#59607a',
  '--border': '#e3e6f0',
  '--input': '#e3e6f0',
  '--ring': '#6366f1',

  '--primary': '#4338ca',
  '--primary-foreground': '#ffffff',
  '--primary-hover': '#3730a3',
  '--primary-hover-foreground': '#ffffff',
  '--secondary': '#eef0ff',
  '--secondary-foreground': '#4338ca',
  '--accent': '#eef0ff',
  '--accent-foreground': '#14162b',
  '--destructive': '#b01545',
  '--destructive-foreground': '#ffffff',

  '--success': '#0b5a52',
  '--success-bg': '#d6f5ef',
  '--warning-fg': '#8a5300',
  '--warning-bg': '#fff1d6',
  '--info-fg': '#0c6a8f',
  '--info-bg': '#dcf4ff',

  '--inverse': '#14162b',
  '--inverse-foreground': '#eef0fa',
  '--inverse-muted': '#a2a9c6',
  '--inverse-accent': '#a5b4fc',

  '--tag-blue-bg': '#e0e7ff',
  '--tag-blue-fg': '#4338ca',
  '--tag-neutral-bg': '#eef0ff',
  '--tag-neutral-fg': '#14162b',
  '--tag-indigo-bg': '#e0e7ff',
  '--tag-indigo-fg': '#3730a3',
  '--tag-violet-bg': '#f3e8ff',
  '--tag-violet-fg': '#6b21a8',
  '--tag-cyan-bg': '#dcf4ff',
  '--tag-cyan-fg': '#0c6a8f',
  '--tag-amber-bg': '#fff1d6',
  '--tag-amber-fg': '#8a5300',
  '--tag-rose-bg': '#ffe3e9',
  '--tag-rose-fg': '#b01545',
  '--tag-green-bg': '#dcfce7',
  '--tag-green-fg': '#166534',
  '--tag-teal-bg': '#d6f5ef',
  '--tag-teal-fg': '#0b5a52',
  '--tag-berry-bg': '#ffe3e9',
  '--tag-berry-fg': '#b01545',

  '--deadline-urgent-bg': '#ffe3e9',
  '--deadline-urgent-fg': '#b01545',
  '--deadline-soon-bg': '#fff1d6',
  '--deadline-soon-fg': '#8a5300',
  '--deadline-warning-bg': '#eef0ff',
  '--deadline-warning-fg': '#4338ca',
  '--deadline-far-bg': '#eef0ff',
  '--deadline-far-fg': '#59607a',
};

const DARK_TOKENS: TokenMap = {
  '--brand-900': '#a5b4fc',
  '--brand-800': '#818cf8',
  '--brand-700': '#a5b4fc',
  '--brand-500': '#a5b4fc',
  '--brand-300': '#4c5f9e',
  '--brand-100': '#22345f',
  '--brand-50': '#121c38',
  '--ink-900': '#eef0fa',
  '--ink-600': '#a2a9c6',
  '--line': '#33497e',
  '--page': '#060810',
  '--surface': '#1b2e60',

  '--violet-600': '#d9c2ff',
  '--violet-100': '#3b2a66',
  '--cyan-700': '#a6e4ff',
  '--cyan-100': '#0e3a4f',
  '--amber-700': '#ffd48a',
  '--amber-100': '#46320f',
  '--rose-600': '#ffa6b8',
  '--rose-100': '#471e2a',
  '--green-600': '#86efac',
  '--green-100': '#103526',
  '--teal-700': '#5eead4',
  '--teal-100': '#0b2e29',
  '--berry-600': '#ffa6b8',
  '--berry-100': '#471e2a',

  '--background': '#060810',
  '--foreground': '#eef0fa',
  '--card': '#1b2e60',
  '--card-foreground': '#eef0fa',
  '--surface-raised': '#1f3568',
  '--popover': '#1f3568',
  '--popover-foreground': '#eef0fa',
  '--muted': '#121c38',
  '--muted-foreground': '#a2a9c6',
  '--border': '#33497e',
  '--input': '#33497e',
  '--ring': '#a5b4fc',

  '--primary': '#a5b4fc',
  '--primary-foreground': '#14162b',
  '--primary-hover': '#818cf8',
  '--primary-hover-foreground': '#14162b',
  '--secondary': '#22345f',
  '--secondary-foreground': '#a5b4fc',
  '--accent': '#22345f',
  '--accent-foreground': '#eef0fa',
  '--destructive': '#ffa6b8',
  '--destructive-foreground': '#14162b',

  '--success': '#5eead4',
  '--success-bg': '#0b2e29',
  '--warning-fg': '#ffd48a',
  '--warning-bg': '#46320f',
  '--info-fg': '#a6e4ff',
  '--info-bg': '#0e3a4f',

  '--inverse': '#1b2e60',
  '--inverse-foreground': '#eef0fa',
  '--inverse-muted': '#a2a9c6',
  '--inverse-accent': '#a5b4fc',

  '--tag-blue-bg': '#22345f',
  '--tag-blue-fg': '#c7cdff',
  '--tag-neutral-bg': '#1b2b50',
  '--tag-neutral-fg': '#eef0fa',
  '--tag-indigo-bg': '#22345f',
  '--tag-indigo-fg': '#c7cdff',
  '--tag-violet-bg': '#3b2a66',
  '--tag-violet-fg': '#d9c2ff',
  '--tag-cyan-bg': '#0e3a4f',
  '--tag-cyan-fg': '#a6e4ff',
  '--tag-amber-bg': '#46320f',
  '--tag-amber-fg': '#ffd48a',
  '--tag-rose-bg': '#471e2a',
  '--tag-rose-fg': '#ffa6b8',
  '--tag-green-bg': '#103526',
  '--tag-green-fg': '#86efac',
  '--tag-teal-bg': '#0b2e29',
  '--tag-teal-fg': '#5eead4',
  '--tag-berry-bg': '#471e2a',
  '--tag-berry-fg': '#ffa6b8',

  '--deadline-urgent-bg': '#471e2a',
  '--deadline-urgent-fg': '#ffa6b8',
  '--deadline-soon-bg': '#46320f',
  '--deadline-soon-fg': '#ffd48a',
  '--deadline-warning-bg': '#22345f',
  '--deadline-warning-fg': '#c7cdff',
  '--deadline-far-bg': '#1b2b50',
  '--deadline-far-fg': '#a2a9c6',
};

export const TOKENS: Record<ThemeName, TokenMap> = {
  light: LIGHT_TOKENS,
  dark: DARK_TOKENS,
};

/** Palette swatches shown on the design page. */
export const PALETTE_GROUPS: ReadonlyArray<{ titleKey: string; tokens: readonly string[] }> = [
  {
    titleKey: 'paletteCore',
    tokens: [
      '--brand-900',
      '--brand-800',
      '--brand-700',
      '--brand-500',
      '--brand-300',
      '--brand-100',
      '--brand-50',
      '--page',
      '--surface',
      '--ink-900',
      '--ink-600',
      '--line',
    ],
  },
  {
    titleKey: 'paletteAccent',
    tokens: [
      '--violet-600',
      '--violet-100',
      '--cyan-700',
      '--cyan-100',
      '--amber-700',
      '--amber-100',
      '--rose-600',
      '--rose-100',
      '--green-600',
      '--green-100',
      '--teal-700',
      '--teal-100',
    ],
  },
];

/**
 * The pairs from DESIGN.md section 2.9, expressed as semantic tokens so the same
 * list works in both themes. Every pair must reach AA (4.5:1) for small text.
 */
export type ContrastPair = {
  label: string;
  fg: string;
  bg: string;
};

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { label: 'Primary button', fg: '--primary-foreground', bg: '--primary' },
  { label: 'Primary hover', fg: '--primary-hover-foreground', bg: '--primary-hover' },
  { label: 'Blue tag', fg: '--tag-blue-fg', bg: '--tag-blue-bg' },
  { label: 'Blue text on page', fg: '--tag-blue-fg', bg: '--background' },
  { label: 'Blue text on card', fg: '--tag-blue-fg', bg: '--card' },
  { label: 'Indigo tag', fg: '--tag-indigo-fg', bg: '--tag-indigo-bg' },
  { label: 'Violet tag', fg: '--tag-violet-fg', bg: '--tag-violet-bg' },
  { label: 'Cyan tag', fg: '--tag-cyan-fg', bg: '--tag-cyan-bg' },
  { label: 'Amber tag', fg: '--tag-amber-fg', bg: '--tag-amber-bg' },
  { label: 'Rose tag', fg: '--tag-rose-fg', bg: '--tag-rose-bg' },
  { label: 'Green tag', fg: '--tag-green-fg', bg: '--tag-green-bg' },
  { label: 'Berry tag', fg: '--tag-berry-fg', bg: '--tag-berry-bg' },
  { label: 'Teal tag', fg: '--tag-teal-fg', bg: '--tag-teal-bg' },
  { label: 'Secondary button', fg: '--secondary-foreground', bg: '--secondary' },
  { label: 'Body text', fg: '--foreground', bg: '--background' },
  { label: 'Secondary text', fg: '--muted-foreground', bg: '--background' },
  { label: 'Secondary text on card', fg: '--muted-foreground', bg: '--card' },
  { label: 'Success', fg: '--success', bg: '--success-bg' },
  { label: 'Warning', fg: '--warning-fg', bg: '--warning-bg' },
  { label: 'Info', fg: '--info-fg', bg: '--info-bg' },
  { label: 'Destructive button', fg: '--destructive-foreground', bg: '--destructive' },
  { label: 'Inverse text', fg: '--inverse-foreground', bg: '--inverse' },
];

function channelToLinear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  if (value.length !== 6) throw new Error(`Unsupported colour ${hex}`);
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(channelToLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}



