import { describe, expect, it } from 'vitest';

import { isActivePath } from '@/lib/navigation';

describe('isActivePath', () => {
  it('matches the home route exactly', () => {
    expect(isActivePath('/', '/')).toBe(true);
    expect(isActivePath('', '/')).toBe(true);
    expect(isActivePath('/explore', '/')).toBe(false);
  });

  it('matches a section and its children', () => {
    expect(isActivePath('/explore', '/explore')).toBe(true);
    expect(isActivePath('/explore/results', '/explore')).toBe(true);
  });

  it('does not match a different section with the same prefix', () => {
    expect(isActivePath('/explorer', '/explore')).toBe(false);
    expect(isActivePath('/saved-items', '/saved')).toBe(false);
  });

  it('handles the account routes used by the menu', () => {
    expect(isActivePath('/profile', '/profile')).toBe(true);
    expect(isActivePath('/profile/edit', '/profile')).toBe(true);
    expect(isActivePath('/onboarding', '/profile')).toBe(false);
  });
});
