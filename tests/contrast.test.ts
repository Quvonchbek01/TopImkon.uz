import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  CONTRAST_PAIRS,
  TOKENS,
  contrastRatio,
  formatRatio,
  type ThemeName,
} from '@/lib/design/tokens';
import { THEME_COLORS } from '@/lib/theme';

/**
 * DESIGN.md v2 sections 2 and 12 are the source of truth for colour. This test
 * proves that the TypeScript mirror, the CSS file and the rendered contrast
 * pairs all agree, in both themes.
 */

const CSS = readFileSync(join(process.cwd(), 'src', 'styles', 'tokens.css'), 'utf8');

function parseBlock(selector: string): Record<string, string> {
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

const lightCss = parseBlock(':root {');
const darkCss = parseBlock("[data-theme='dark'] {");

function resolveCss(name: string, theme: ThemeName, seen = new Set<string>()): string {
  const source = theme === 'light' ? lightCss : darkCss;
  const raw = source[name] ?? lightCss[name];
  if (!raw) throw new Error(`Unknown token ${name}`);
  if (seen.has(name)) throw new Error(`Circular token reference at ${name}`);

  const variable = raw.match(/^var\((--[\w-]+)\)$/);
  if (!variable) return raw;
  return resolveCss(variable[1]!, theme, new Set([...seen, name]));
}

describe.each(['light', 'dark'] as const)('%s theme tokens', (theme) => {
  it('match the machine-readable mirror exactly', () => {
    for (const [token, value] of Object.entries(TOKENS[theme])) {
      expect(resolveCss(token, theme), token).toBe(value);
    }
  });

  it('pass AA contrast for every DESIGN.md 2.7 pair', () => {
    for (const pair of CONTRAST_PAIRS) {
      const foreground = TOKENS[theme][pair.fg];
      const background = TOKENS[theme][pair.bg];
      expect(foreground, pair.fg).toBeDefined();
      expect(background, pair.bg).toBeDefined();

      const ratio = contrastRatio(foreground!, background!);
      expect(ratio, `${pair.label} (${theme}) is ${formatRatio(ratio)}`).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });
});

describe('palette', () => {
  it('keeps the AA-safe indigo values', () => {
    expect(TOKENS.light['--brand-900']).toBe('#4338ca');
    expect(TOKENS.light['--brand-500']).toBe('#6366f1');
    expect(TOKENS.light['--berry-600']).toBe('#b01545');
  });

  it('uses the midnight dark (default) theme', () => {
    expect(TOKENS.dark['--background']).toBe('#060810');
    expect(TOKENS.dark['--primary']).toBe('#a5b4fc');
    expect(TOKENS.dark['--ring']).toBe('#a5b4fc');
    expect(TOKENS.dark['--destructive']).toBe('#ffa6b8');
  });

  it('includes the re-allowed green accent tag', () => {
    expect(TOKENS.light['--tag-green-fg']).toBe('#166534');
    expect(TOKENS.dark['--tag-green-fg']).toBe('#86efac');
  });

  it('keeps the theme-color meta values in sync', () => {
    expect(TOKENS.light['--page']).toBe(THEME_COLORS.light.toLowerCase());
    expect(TOKENS.dark['--background']).toBe(THEME_COLORS.dark.toLowerCase());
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
