import { describe, expect, it } from 'vitest';

import { loginSchema, safeNextPath, signupSchema } from '@/lib/auth/schemas';
import { COMPLETENESS_WEIGHTS, profileCompleteness } from '@/lib/profile/completeness';

const coreProfile = {
  full_name: 'Aziza Karimova',
  education_level: 'bachelor',
  fields_of_study: ['computer_science_it'],
  interested_types: ['internship'],
  interested_countries: ['UZ'],
  funding_need: 'any',
};

describe('profileCompleteness', () => {
  it('returns 0 for an empty or missing profile', () => {
    expect(profileCompleteness(null)).toBe(0);
    expect(profileCompleteness({})).toBe(0);
  });

  it('counts the six core fields as 90%', () => {
    expect(profileCompleteness(coreProfile)).toBe(90);
    expect(COMPLETENESS_WEIGHTS.full_name + COMPLETENESS_WEIGHTS.education_level).toBe(30);
  });

  it('fills the last 10% with optional fields', () => {
    expect(
      profileCompleteness({
        ...coreProfile,
        university: 'Westminster International University',
        gpa: 3.8,
        language_certificates: [{ test: 'ielts', score: 7 }],
      }),
    ).toBe(100);
  });

  it('adds the optional parts independently', () => {
    expect(profileCompleteness({ ...coreProfile, university: 'WIUT' })).toBe(94);
    expect(profileCompleteness({ ...coreProfile, gpa: 4 })).toBe(93);
  });

  it('ignores whitespace-only values', () => {
    expect(profileCompleteness({ ...coreProfile, full_name: '   ' })).toBe(75);
  });

  it('does not count "no certificate" as a filled language field', () => {
    expect(profileCompleteness({ ...coreProfile, language_certificates: [{ test: 'none' }] })).toBe(
      90,
    );
  });
});

describe('safeNextPath', () => {
  it('accepts an internal path in the same locale', () => {
    expect(safeNextPath('/uz/saved', 'uz')).toBe('/uz/saved');
  });

  it('rejects other locales, protocols and auth loops', () => {
    expect(safeNextPath('/ru/saved', 'uz')).toBe('/uz/profile');
    expect(safeNextPath('https://evil.example', 'uz')).toBe('/uz/profile');
    expect(safeNextPath('//evil.example', 'uz')).toBe('/uz/profile');
    expect(safeNextPath('/uz/auth/login', 'uz')).toBe('/uz/profile');
    expect(safeNextPath(null, 'uz')).toBe('/uz/profile');
  });
});

describe('auth schemas', () => {
  it('accepts a valid login and rejects a short password', () => {
    expect(loginSchema.safeParse({ email: 'a@example.com', password: 'password1' }).success).toBe(
      true,
    );
    expect(loginSchema.safeParse({ email: 'a@example.com', password: 'short' }).success).toBe(
      false,
    );
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'password1' }).success).toBe(
      false,
    );
  });

  it('requires a name on signup', () => {
    expect(
      signupSchema.safeParse({ full_name: '', email: 'a@example.com', password: 'password1' })
        .success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        full_name: 'Aziza',
        email: 'a@example.com',
        password: 'password1',
      }).success,
    ).toBe(true);
  });
});
