/**
 * Machine-readable mirror of `src/styles/tokens.css` (DESIGN.md v2 section 2).
 * The `/dev/design` contrast table and `tests/contrast.test.ts` use it, and the
 * test fails if this file and the CSS drift apart.
 *
 * Values are the final computed colours; the CSS may express them through a
 * `var()` chain.
 */

export type ThemeName = 'light' | 'dark';

export type TokenMap = Record<string, string>;

const LIGHT_TOKENS: TokenMap = {
  '--orange-500': '#ff8a33',
  '--orange-600': '#b84e06',
  '--orange-700': '#a34400',
  '--apricot-400': '#ffb982',
  '--peach-100': '#ffe6d0',
  '--peach-50': '#fff3e8',
  '--cream-25': '#fffaf4',
  '--surface': '#ffffff',
  '--espresso-900': '#2b1608',
  '--cocoa-700': '#5a2e12',
  '--brown-500': '#6b5545',
  '--sand-200': '#ebdccb',
  '--sand-100': '#f5ebdd',
  '--teal-700': '#0e5a6b',
  '--teal-500': '#1b8a9c',
  '--teal-100': '#ddf0f3',
  '--sunflower-400': '#ffc53d',
  '--sunflower-100': '#fff3cc',
  '--sunflower-800': '#7a5300',
  '--plum-600': '#7a3e7a',
  '--plum-100': '#f3e4f3',
  '--berry-600': '#b81d3e',
  '--berry-100': '#fde3e9',

  '--background': '#fffaf4',
  '--foreground': '#2b1608',
  '--card': '#ffffff',
  '--card-foreground': '#2b1608',
  '--popover': '#ffffff',
  '--popover-foreground': '#2b1608',
  '--muted': '#f5ebdd',
  '--muted-foreground': '#6b5545',
  '--border': '#ebdccb',
  '--input': '#ebdccb',
  '--ring': '#1b8a9c',

  '--primary': '#ff8a33',
  '--primary-foreground': '#2b1608',
  '--primary-hover': '#b84e06',
  '--primary-hover-foreground': '#ffffff',
  '--secondary': '#ddf0f3',
  '--secondary-foreground': '#0e5a6b',
  '--accent': '#fff3e8',
  '--accent-foreground': '#2b1608',
  '--destructive': '#b81d3e',
  '--destructive-foreground': '#ffffff',

  '--success': '#0e5a6b',
  '--success-bg': '#ddf0f3',
  '--warning-fg': '#7a5300',
  '--warning-bg': '#fff3cc',
  '--info-fg': '#0e5a6b',
  '--info-bg': '#ddf0f3',

  '--inverse': '#2b1608',
  '--inverse-foreground': '#fffaf4',
  '--inverse-muted': '#c9b3a0',
  '--inverse-accent': '#ff8a33',

  '--tag-orange-bg': '#ffe6d0',
  '--tag-orange-fg': '#a34400',
  '--tag-teal-bg': '#ddf0f3',
  '--tag-teal-fg': '#0e5a6b',
  '--tag-sunflower-bg': '#fff3cc',
  '--tag-sunflower-fg': '#7a5300',
  '--tag-plum-bg': '#f3e4f3',
  '--tag-plum-fg': '#7a3e7a',
  '--tag-espresso-bg': '#f5ebdd',
  '--tag-espresso-fg': '#2b1608',
  '--tag-berry-bg': '#fde3e9',
  '--tag-berry-fg': '#b81d3e',

  '--deadline-urgent-bg': '#fde3e9',
  '--deadline-urgent-fg': '#b81d3e',
  '--deadline-soon-bg': '#ffe6d0',
  '--deadline-soon-fg': '#a34400',
  '--deadline-warning-bg': '#fff3cc',
  '--deadline-warning-fg': '#7a5300',
  '--deadline-far-bg': '#f5ebdd',
  '--deadline-far-fg': '#6b5545',
};

const DARK_TOKENS: TokenMap = {
  '--orange-500': '#ffa05a',
  '--orange-600': '#ffb982',
  '--orange-700': '#ffc49b',
  '--apricot-400': '#d98d58',
  '--peach-100': '#4a2d1c',
  '--peach-50': '#38251a',
  '--cream-25': '#1a100a',
  '--surface': '#251912',
  '--espresso-900': '#fbefe3',
  '--cocoa-700': '#e5cbb6',
  '--brown-500': '#c9b3a0',
  '--sand-200': '#4a382c',
  '--sand-100': '#30221a',
  '--teal-700': '#5cc0d0',
  '--teal-500': '#5cc0d0',
  '--teal-100': '#173943',
  '--sunflower-400': '#ffd36b',
  '--sunflower-100': '#453817',
  '--sunflower-800': '#ffd36b',
  '--plum-600': '#d6a0d6',
  '--plum-100': '#38253a',
  '--berry-600': '#ff6b88',
  '--berry-100': '#431f2a',

  '--background': '#1a100a',
  '--foreground': '#fbefe3',
  '--card': '#251912',
  '--card-foreground': '#fbefe3',
  '--popover': '#30221a',
  '--popover-foreground': '#fbefe3',
  '--muted': '#30221a',
  '--muted-foreground': '#c9b3a0',
  '--border': '#4a382c',
  '--input': '#4a382c',
  '--ring': '#5cc0d0',

  '--primary': '#ffa05a',
  '--primary-foreground': '#2b1608',
  '--primary-hover': '#ffb982',
  '--primary-hover-foreground': '#2b1608',
  '--secondary': '#173943',
  '--secondary-foreground': '#5cc0d0',
  '--accent': '#38251a',
  '--accent-foreground': '#fbefe3',
  '--destructive': '#ff6b88',
  '--destructive-foreground': '#2b1608',

  '--success': '#5cc0d0',
  '--success-bg': '#173943',
  '--warning-fg': '#ffd36b',
  '--warning-bg': '#453817',
  '--info-fg': '#5cc0d0',
  '--info-bg': '#173943',

  '--inverse': '#140b06',
  '--inverse-foreground': '#fbefe3',
  '--inverse-muted': '#c9b3a0',
  '--inverse-accent': '#ffa05a',

  '--tag-orange-bg': '#4a2d1c',
  '--tag-orange-fg': '#ffb982',
  '--tag-teal-bg': '#173943',
  '--tag-teal-fg': '#5cc0d0',
  '--tag-sunflower-bg': '#453817',
  '--tag-sunflower-fg': '#ffd36b',
  '--tag-plum-bg': '#38253a',
  '--tag-plum-fg': '#d6a0d6',
  '--tag-espresso-bg': '#30221a',
  '--tag-espresso-fg': '#fbefe3',
  '--tag-berry-bg': '#431f2a',
  '--tag-berry-fg': '#ff6b88',

  '--deadline-urgent-bg': '#431f2a',
  '--deadline-urgent-fg': '#ff6b88',
  '--deadline-soon-bg': '#4a2d1c',
  '--deadline-soon-fg': '#ffb982',
  '--deadline-warning-bg': '#453817',
  '--deadline-warning-fg': '#ffd36b',
  '--deadline-far-bg': '#30221a',
  '--deadline-far-fg': '#c9b3a0',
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
      '--orange-500',
      '--orange-600',
      '--orange-700',
      '--apricot-400',
      '--peach-100',
      '--peach-50',
      '--cream-25',
      '--surface',
      '--espresso-900',
      '--cocoa-700',
      '--brown-500',
      '--sand-200',
      '--sand-100',
    ],
  },
  {
    titleKey: 'paletteAccent',
    tokens: [
      '--teal-700',
      '--teal-500',
      '--teal-100',
      '--sunflower-400',
      '--sunflower-100',
      '--sunflower-800',
      '--plum-600',
      '--plum-100',
      '--berry-600',
      '--berry-100',
    ],
  },
];

/**
 * The pairs from DESIGN.md section 2.7, expressed as semantic tokens so the same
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
  { label: 'Orange tag', fg: '--tag-orange-fg', bg: '--tag-orange-bg' },
  { label: 'Orange text on page', fg: '--tag-orange-fg', bg: '--background' },
  { label: 'Orange text on card', fg: '--tag-orange-fg', bg: '--card' },
  { label: 'Berry tag', fg: '--tag-berry-fg', bg: '--tag-berry-bg' },
  { label: 'Teal tag', fg: '--tag-teal-fg', bg: '--tag-teal-bg' },
  { label: 'Plum tag', fg: '--tag-plum-fg', bg: '--tag-plum-bg' },
  { label: 'Secondary button', fg: '--secondary-foreground', bg: '--secondary' },
  { label: 'Body text', fg: '--foreground', bg: '--background' },
  { label: 'Secondary text', fg: '--muted-foreground', bg: '--background' },
  { label: 'Secondary text on card', fg: '--muted-foreground', bg: '--card' },
  { label: 'Success', fg: '--success', bg: '--success-bg' },
  { label: 'Warning', fg: '--warning-fg', bg: '--warning-bg' },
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
