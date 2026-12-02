import { describe, expect, it } from 'vitest';

import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  THEMES,
  isThemePreference,
  nextTheme,
  resolveTheme,
} from '@/lib/theme';

describe('theme preference', () => {
  it('keeps the documented storage key and default', () => {
    expect(THEME_STORAGE_KEY).toBe('topimkon-theme');
    expect(DEFAULT_THEME).toBe('system');
    expect(THEMES).toEqual(['light', 'dark', 'system']);
  });

  it('accepts only the three allowed values', () => {
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('system')).toBe(true);
    expect(isThemePreference('blue')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
    expect(isThemePreference(undefined)).toBe(false);
  });

  it('lets the manual choice win over the system preference', () => {
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
  });

  it('follows the system preference in system mode', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('cycles light -> dark -> system -> light', () => {
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('dark')).toBe('system');
    expect(nextTheme('system')).toBe('light');
  });
});
