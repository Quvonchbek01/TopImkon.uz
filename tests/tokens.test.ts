import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { THEME_COLORS } from '@/lib/theme';

/**
 * DESIGN.md sections 2 and 10 are the source of truth for colours. Components
 * use semantic tokens, so the token file is the only place a raw hex may live.
 * These checks keep the palette honest and prove AA contrast for the pairs the
 * UI actually renders, in both themes.
 */

const CSS = readFileSync(join(process.cwd(), 'src', 'styles', 'tokens.css'), 'utf8');

function block(selector: string): Record<string, string> {
  const start = CSS.indexOf(selector);
  if (start < 0) throw new Error(`Missing block ${selector}`);

  const end = CSS.indexOf('\n}', start);
  const body = CSS.slice(start, end);

  const tokens: Record<string, string> = {};
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[match[1]!] = match[2]!.trim().toLowerCase();
  }
  return tokens;
}

const light = block(':root {');
const dark = block("[data-theme='dark'] {");

function resolve(name: string, theme: 'light' | 'dark', seen = new Set<string>()): string {
  const source = theme === 'light' ? light : dark;
  const raw = source[name] ?? light[name];
  if (!raw) throw new Error(`Unknown token ${name}`);
  if (seen.has(name)) throw new Error(`Circular token reference at ${name}`);

  const variable = raw.match(/^var\((--[\w-]+)\)$/);
  if (!variable) return raw;
  return resolve(variable[1]!, theme, new Set([...seen, name]));
}

function rgb(color: string): [number, number, number] {
  const hex = color.replace('#', '');
  if (hex.length === 3) {
    return [0, 1, 2].map((index) => parseInt(hex[index]! + hex[index]!, 16)) as [
      number,
      number,
      number,
    ];
  }
  if (hex.length !== 6) throw new Error(`Unsupported colour ${color}`);
  return [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16)) as [
    number,
    number,
    number,
  ];
}

function luminance(color: string): number {
  const [r, g, b] = rgb(color).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

const PAIRS: ReadonlyArray<readonly [string, string, string]> = [
  ['text on page', '--foreground', '--background'],
  ['secondary text', '--muted-foreground', '--background'],
  ['secondary text on card', '--muted-foreground', '--card'],
  ['primary button', '--primary-foreground', '--primary'],
  ['primary hover', '--primary-hover-foreground', '--primary-hover'],
  ['secondary button', '--secondary-foreground', '--secondary'],
  ['inverse text', '--inverse-foreground', '--inverse'],
  ['inverse muted text', '--inverse-muted', '--inverse'],
  ['destructive button', '--destructive-foreground', '--destructive'],
  ['info', '--info-fg', '--info-bg'],
  ['warning', '--warning-fg', '--warning-bg'],
  ['success', '--success', '--success-bg'],
  ['tag orange', '--tag-orange-fg', '--tag-orange-bg'],
  ['tag teal', '--tag-teal-fg', '--tag-teal-bg'],
  ['tag sunflower', '--tag-sunflower-fg', '--tag-sunflower-bg'],
  ['tag plum', '--tag-plum-fg', '--tag-plum-bg'],
  ['tag espresso', '--tag-espresso-fg', '--tag-espresso-bg'],
  ['tag berry', '--tag-berry-fg', '--tag-berry-bg'],
  ['deadline urgent', '--deadline-urgent-fg', '--deadline-urgent-bg'],
  ['deadline soon', '--deadline-soon-fg', '--deadline-soon-bg'],
  ['deadline warning', '--deadline-warning-fg', '--deadline-warning-bg'],
  ['deadline far', '--deadline-far-fg', '--deadline-far-bg'],
];

describe.each(['light', 'dark'] as const)('%s theme tokens', (theme) => {
  it('has the DESIGN.md palette values', () => {
    const expected: Record<string, string> =
      theme === 'light'
        ? {
            '--orange-500': '#ff8a33',
            '--orange-600': '#b84e06',
            '--orange-700': '#a94405',
            '--peach-100': '#ffe6d0',
            '--cream-25': '#fffaf4',
            '--espresso-900': '#2b1608',
            '--teal-700': '#0e5a6b',
            '--berry-600': '#b91c3b',
          }
        : {
            '--orange-500': '#ffa05a',
            '--orange-600': '#ffb982',
            '--espresso-900': '#fbefe3',
            '--teal-700': '#5cc0d0',
            '--berry-600': '#ff6b88',
            '--background': '#1a100a',
          };

    for (const [token, value] of Object.entries(expected)) {
      expect(resolve(token, theme), token).toBe(value);
    }
  });

  it('passes AA contrast for every rendered text pair', () => {
    for (const [label, foreground, background] of PAIRS) {
      const ratio = contrast(resolve(foreground, theme), resolve(background, theme));
      expect(ratio, `${label} (${theme}) is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('has a visible focus colour on page and card surfaces', () => {
    for (const surface of ['--background', '--surface'] as const) {
      expect(contrast(resolve('--ring', theme), resolve(surface, theme))).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('palette hygiene', () => {
  it('never defines a green brand colour', () => {
    const greenNames = Object.keys({ ...light, ...dark }).filter((name) =>
      /green|emerald|lime/i.test(name),
    );
    expect(greenNames).toEqual([]);
  });

  it('keeps the theme-color meta values in sync with the tokens', () => {
    expect(resolve('--cream-25', 'light')).toBe(THEME_COLORS.light.toLowerCase());
    expect(resolve('--background', 'dark')).toBe(THEME_COLORS.dark.toLowerCase());
  });

  it('keeps raw hex values out of TSX files', () => {
    const files = walk(join(process.cwd(), 'src')).filter((file) => file.endsWith('.tsx'));

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      const matches = source.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
      expect(matches, `${file} contains raw hex colours`).toEqual([]);
    }
  });
});

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
