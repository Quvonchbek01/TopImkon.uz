import { describe, expect, it } from 'vitest';

import { TONE_SURFACE, typeChipClass, typeSurfaceClass, typeTone } from '@/lib/opportunity/type-color';
import { isOpportunityType, OPPORTUNITY_TYPES } from '@/lib/opportunity/types';

describe('OPPORTUNITY_TYPES', () => {
  it('contains the 14 taxonomy values without duplicates', () => {
    expect(OPPORTUNITY_TYPES).toHaveLength(14);
    expect(new Set(OPPORTUNITY_TYPES).size).toBe(OPPORTUNITY_TYPES.length);
  });

  it('uses snake_case slugs that are safe in a query string', () => {
    for (const type of OPPORTUNITY_TYPES) {
      expect(type).toMatch(/^[a-z]+(_[a-z]+)*$/);
    }
  });
});

describe('isOpportunityType', () => {
  it('accepts every known type', () => {
    for (const type of OPPORTUNITY_TYPES) {
      expect(isOpportunityType(type)).toBe(true);
    }
  });

  it('rejects unknown values such as empty strings, wrong casing and objects', () => {
    expect(isOpportunityType('')).toBe(false);
    expect(isOpportunityType('Internship')).toBe(false);
    expect(isOpportunityType('scholarship')).toBe(false);
    expect(isOpportunityType(null)).toBe(false);
    expect(isOpportunityType(undefined)).toBe(false);
    expect(isOpportunityType(42)).toBe(false);
    expect(isOpportunityType({ type: 'grant' })).toBe(false);
  });
});

describe('type colours', () => {
  it('gives every type a tone with a static surface class', () => {
    for (const type of OPPORTUNITY_TYPES) {
      const tone = typeTone(type);
      expect(TONE_SURFACE[tone]).toBeTypeOf('string');
      expect(typeSurfaceClass(type)).toBe(TONE_SURFACE[tone]);
    }
  });

  it('uses literal Tailwind classes so the scanner can find them', () => {
    for (const className of Object.values(TONE_SURFACE)) {
      expect(className).toMatch(/^bg-tag-[a-z]+-bg text-tag-[a-z]+-fg$/);
    }
  });

  it('gives every type a pale chip class for filters and shortcuts', () => {
    for (const type of OPPORTUNITY_TYPES) {
      expect(typeChipClass(type)).toMatch(/^chip-tone text-tag-[a-z]+-fg$/);
    }
  });

  it('spreads the type families across the accent hues', () => {
    expect(typeTone('internship')).toBe('indigo');
    expect(typeTone('job_entry')).toBe('cyan');
    expect(typeTone('scholarship_master')).toBe('violet');
    expect(typeTone('scholarship_phd')).toBe('indigo');
    expect(typeTone('grant')).toBe('amber');
    expect(typeTone('summer_school')).toBe('cyan');
    expect(typeTone('course')).toBe('green');
    expect(typeTone('exchange')).toBe('teal');
    expect(typeTone('volunteering')).toBe('green');
    expect(typeTone('research_program')).toBe('violet');
    expect(typeTone('fellowship')).toBe('amber');
    expect(typeTone('competition')).toBe('rose');
    expect(typeTone('conference')).toBe('neutral');
  });
});
