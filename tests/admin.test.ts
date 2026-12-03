import { describe, expect, it } from 'vitest';

import { findOldAlphabet, findOldAlphabetInFields } from '@/lib/admin/alphabet-check';
import { isStaffRole } from '@/lib/admin/roles';
import {
  firstListingError,
  listingFormSchema,
  parseListingForm,
  parseTranslationForm,
} from '@/lib/validation/admin-listing';

/** Builds a FormData exactly like the admin form would for the given overrides. */
function baseForm(overrides: Record<string, string> = {}): FormData {
  const fields: Record<string, string> = {
    slug: 'demo-listing',
    organization_name: 'Demo University',
    type: 'scholarship_master',
    country: 'UZ',
    region: 'central_asia',
    funding_type: 'fully_funded',
    deadline_type: 'rolling',
    nationality_rule: 'open_to_all',
    application_url: 'https://example.org/apply',
    source_url: 'https://example.org/source',
    status: 'draft',
    title_uz: 'Sinov stipendiyasi',
  };

  const form = new FormData();
  for (const [key, value] of Object.entries({ ...fields, ...overrides })) {
    if (value === '') continue;
    form.append(key, value);
  }
  return form;
}

function parse(form: FormData) {
  return listingFormSchema.safeParse({
    ...parseListingForm(form),
    translations: (['uz', 'ru', 'en'] as const)
      .map((locale) => parseTranslationForm(form, locale))
      .filter((translation) => translation.title.length > 0),
  });
}

const APOSTROPHE = String.fromCharCode(0x02bb);
const G_APOSTROPHE = `g${APOSTROPHE}`;

describe('listingFormSchema', () => {
  it('accepts a minimal draft with one title', () => {
    expect(parse(baseForm()).success).toBe(true);
  });

  it('needs a title in at least one language', () => {
    expect(parse(baseForm({ title_uz: '' })).success).toBe(false);
  });

  it('requires a date only for a fixed deadline', () => {
    const fixed = parse(baseForm({ deadline_type: 'fixed' }));
    expect(fixed.success).toBe(false);
    if (!fixed.success) {
      expect(firstListingError(fixed.error)).toMatchObject({
        path: 'deadline_date',
        code: 'deadline_required',
      });
    }

    expect(parse(baseForm({ deadline_type: 'fixed', deadline_date: '2027-03-01' })).success).toBe(
      true,
    );
  });

  it('rejects a remote hybrid listing', () => {
    expect(parse(baseForm({ is_remote: 'on', is_hybrid: 'on' })).success).toBe(false);
  });

  it('keeps GPA and its scale together and rejects an out-of-range GPA', () => {
    expect(parse(baseForm({ min_gpa: '3.5', gpa_scale: '4' })).success).toBe(true);
    expect(parse(baseForm({ min_gpa: '4.5', gpa_scale: '4' })).success).toBe(false);
  });

  it('rejects a bad slug', () => {
    expect(parse(baseForm({ slug: 'Bad Slug!' })).success).toBe(false);
  });

  it('ignores empty translation rows', () => {
    expect(parseTranslationForm(baseForm(), 'ru').title).toBe('');
  });
});

describe('findOldAlphabet', () => {
  it('finds the old apostrophe letters', () => {
    expect(findOldAlphabet(`O${APOSTROPHE}zbekiston yoshlari`, 'uz')).toContainEqual({
      kind: 'letters',
      sample: APOSTROPHE,
    });
    expect(findOldAlphabet("to'g'ri yo'l", 'uz')[0]?.kind).toBe('letters');
    expect(findOldAlphabet(`to${G_APOSTROPHE}ri`, 'uz')[0]?.kind).toBe('letters');
  });

  it('finds sh/ch only in Uzbek text and skips real names', () => {
    expect(findOldAlphabet('Shahar markazida', 'uz')[0]).toMatchObject({
      kind: 'digraph',
      sample: 'Shahar',
    });
    expect(findOldAlphabet('Maç, çarçara', 'uz')).toHaveLength(0);
    expect(findOldAlphabet('Washington University', 'uz')).toHaveLength(0);
    expect(findOldAlphabet('architect meeting', 'en')).toHaveLength(0);
  });

  it('accepts the new alphabet', () => {
    const newText = '\u00D6zbekiston y\u00f6\u011Fri, \u015Fahar, \u00E7ar\u00E7ara, ma\u2019lumot';
    expect(findOldAlphabet(newText, 'uz')).toHaveLength(0);
    expect(findOldAlphabet(null, 'uz')).toHaveLength(0);
  });

  it('collects field-level hits for the form warning', () => {
    const hits = findOldAlphabetInFields('uz', {
      title: 'Shahar maktabi',
      short_summary: "O'zbekistonda",
      description_md: null,
    });
    expect(hits).toContain('title:digraph');
    expect(hits).toContain('short_summary:letters');
  });
});

describe('isStaffRole', () => {
  it('accepts only admin and editor', () => {
    expect(isStaffRole('admin')).toBe(true);
    expect(isStaffRole('editor')).toBe(true);
    expect(isStaffRole('user')).toBe(false);
    expect(isStaffRole(null)).toBe(false);
    expect(isStaffRole(undefined)).toBe(false);
  });
});
