import { describe, expect, it } from 'vitest';

import { exploreTypePath, exploreTypePaths } from '@/lib/opportunity/type-path';
import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';

describe('exploreTypePath', () => {
  it('builds the path of a type landing page', () => {
    expect(exploreTypePath('fellowship')).toBe('/explore/fellowship');
    expect(exploreTypePath('scholarship_master')).toBe('/explore/scholarship_master');
  });

  it('covers every taxonomy type exactly once, under /explore/', () => {
    const paths = exploreTypePaths();
    expect(paths).toHaveLength(OPPORTUNITY_TYPES.length);
    expect(new Set(paths).size).toBe(OPPORTUNITY_TYPES.length);
    for (const path of paths) expect(path.startsWith('/explore/')).toBe(true);
    // No type may collide with the plain Explore path.
    expect(paths).not.toContain('/explore');
  });
});
