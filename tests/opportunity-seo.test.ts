import { describe, expect, it } from 'vitest';

import type { DetailData } from '@/lib/opportunity/detail';
import { buildJsonLd, pickTranslation, serializeJsonLd } from '@/lib/opportunity/seo';

const translation = {
  title: 'Summer school in Tashkent',
  short_summary: 'Two weeks of workshops.',
  description_md: null,
  benefits: null,
  how_to_apply: null,
};

function detail(overrides: Partial<DetailData> = {}): DetailData {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'summer-school',
    type: 'summer_school',
    country: 'UZ',
    region: 'central_asia',
    city: 'Tashkent',
    is_remote: false,
    is_hybrid: false,
    funding_type: 'fully_funded',
    funding_details: null,
    stipend_amount: null,
    currency: null,
    deadline_type: 'fixed',
    deadline_date: '2027-03-01',
    typical_month: null,
    start_date: null,
    duration_months: 2,
    education_levels: ['bachelor'],
    fields_of_study: ['computer_science'],
    nationality_rule: 'open_to_all',
    nationality_countries: [],
    min_gpa: null,
    gpa_scale: null,
    age_min: null,
    age_max: null,
    language_requirements: [],
    required_documents: [],
    application_url: 'https://example.org/apply',
    source_url: 'https://example.org/source',
    is_verified: true,
    is_featured: false,
    is_demo: true,
    status: 'published',
    views_count: 0,
    saves_count: 0,
    uzbekistan_eligible: true,
    created_at: '2026-11-01T00:00:00Z',
    organization: { name: 'Example University', logo_url: null, website: 'https://example.org' },
    translations: { en: translation },
    ...overrides,
  };
}

describe('pickTranslation', () => {
  it('prefers the requested locale', () => {
    const uz = { ...translation, title: 'Toshkentda yozgi maktab' };
    const data = detail({ translations: { uz, en: translation } });
    expect(pickTranslation(data.translations, 'uz')?.title).toBe('Toshkentda yozgi maktab');
  });

  it('falls back to English, then to any locale, then to null', () => {
    const data = detail({ translations: { en: translation } });
    expect(pickTranslation(data.translations, 'ru')?.title).toBe(translation.title);
    expect(pickTranslation({ ru: translation }, 'uz')?.title).toBe(translation.title);
    expect(pickTranslation({}, 'uz')).toBeNull();
  });
});

describe('buildJsonLd', () => {
  it('describes an open listing with a provider and an in-stock offer', () => {
    const jsonLd = buildJsonLd({ detail: detail(), translation, locale: 'en', open: true });

    expect(jsonLd['@type']).toBe('EducationalOccupationalProgram');
    expect(jsonLd.name).toBe(translation.title);
    expect(jsonLd.url).toContain('/en/opportunities/summer-school');
    expect(jsonLd.inLanguage).toBe('en');
    expect(jsonLd.provider.name).toBe('Example University');
    expect(jsonLd.provider.sameAs).toBe('https://example.org');
    expect(jsonLd.timeRequired).toBe('P2M');
    expect(jsonLd.offers.availability).toBe('https://schema.org/InStock');
    expect(jsonLd.offers.validThrough).toBe('2027-03-01');
  });

  it('marks a closed listing as sold out and omits unknown fields', () => {
    const jsonLd = buildJsonLd({
      detail: detail({ duration_months: null, deadline_date: null }),
      translation: { ...translation, short_summary: null },
      locale: 'uz',
      open: false,
    });

    expect(jsonLd.offers.availability).toBe('https://schema.org/SoldOut');
    expect(jsonLd).not.toHaveProperty('timeRequired');
    expect(jsonLd).not.toHaveProperty('description');
    expect(jsonLd.offers).not.toHaveProperty('validThrough');
  });
});

describe('serializeJsonLd', () => {
  it('escapes "<" so a title cannot close the script tag', () => {
    const output = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(output).not.toContain('<');
    expect(JSON.parse(output).name).toBe('</script><script>alert(1)</script>');
  });
});
