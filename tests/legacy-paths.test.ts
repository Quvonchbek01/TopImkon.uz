import { describe, expect, it } from 'vitest';

import { legacyLocalePath } from '@/lib/i18n/legacy-paths';

describe('legacyLocalePath', () => {
  it('moves the old underscore Cyrillic routes to the BCP 47 code', () => {
    expect(legacyLocalePath('/uz_cyrl')).toBe('/uz-Cyrl');
    expect(legacyLocalePath('/uz_cyrl/explore')).toBe('/uz-Cyrl/explore');
  });

  it('moves stale uz-Latn-UZ links to the Latin locale instead of 404ing', () => {
    expect(legacyLocalePath('/uz-Latn-UZ')).toBe('/uz');
    expect(legacyLocalePath('/uz-Latn-UZ/explore')).toBe('/uz/explore');
    expect(legacyLocalePath('/uz-Latn-UZ/opportunities/gates-2027')).toBe(
      '/uz/opportunities/gates-2027',
    );
  });

  it('leaves every current route alone', () => {
    const current = ['/uz', '/uz/explore', '/uz-Cyrl', '/uz-Cyrl/terms', '/ru', '/en/about'];
    for (const path of current) expect(legacyLocalePath(path)).toBeNull();
  });

  it('does not match a longer segment that only starts the same', () => {
    expect(legacyLocalePath('/uz_cyrlly')).toBeNull();
    expect(legacyLocalePath('/uz-Latn-UZx')).toBeNull();
    expect(legacyLocalePath('/uz-Latn')).toBeNull();
  });
});
