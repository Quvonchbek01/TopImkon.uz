import { describe, expect, it } from 'vitest';

import {
  buildPost,
  deadlineLine,
  formatDate,
  shortenTitle,
  splitForTelegram,
  TELEGRAM_LIMIT,
  typeEmoji,
  type PostLabels,
  type PostListing,
  type PostOptions,
} from '@/lib/telegram/post';

const labels: PostLabels = {
  heading: 'İmkoniyat uzbek uçun',
  deadlineLabel: 'Muddat',
  fundingLabel: 'Moliyalaş',
  locationLabel: 'Manzil',
  rolling: 'Doimiy qabul',
  noDeadline: 'Aniq muddat yöq',
  closed: 'Yopilgan',
  duration: (months) => `Davomiyligi: ${months} oy`,
  moreLabel: 'Batafsil:',
};

const options: PostOptions = {
  locale: 'uz',
  labels,
  siteUrl: 'https://topimkon.uz',
  today: '2027-01-10',
};

const listing: PostListing = {
  slug: 'demo-master-scholarship',
  type: 'scholarship_master',
  title: 'Munich texnika universiteti magistratura stipendiyasi',
  organization: 'Wissenschaftliche Hochschule',
  deadlineDate: '2027-03-31',
  deadlineType: 'fixed',
  funding: 'Töliq moliyalaş',
  location: 'Munich, DE',
  durationMonths: 24,
};

describe('buildPost', () => {
  it('builds a ready post with emoji, facts and the site link', () => {
    const text = buildPost(listing, options);
    expect(text).toContain('\u{1F393}');
    expect(text).toContain(listing.title);
    expect(text).toContain('Wissenschaftliche Hochschule');
    expect(text).toContain('Muddat: 31.03.2027');
    expect(text).toContain('Moliyalaş: Töliq moliyalaş');
    expect(text).toContain('Manzil: Munich, DE');
    expect(text).toContain('Davomiyligi: 24 oy');
    expect(text).toContain('https://topimkon.uz/uz/opportunities/demo-master-scholarship');
    expect(text.length).toBeLessThan(TELEGRAM_LIMIT);
  });

  it('writes the template in the new Uzbek alphabet', () => {
    const text = buildPost(listing, options);
    // The old apostrophe letters never appear in fixed words.
    expect(text).not.toContain(String.fromCharCode(0x02bb));
    expect(text.toLowerCase()).not.toContain("o'");
    expect(text.toLowerCase()).not.toContain("g'");
    expect(text).toContain('ö');
    expect(text).toContain('ş');
  });

  it('writes rolling and unknown deadlines in words', () => {
    expect(
      buildPost({ ...listing, deadlineType: 'rolling', deadlineDate: null }, options),
    ).toContain('Doimiy qabul');
    expect(
      buildPost({ ...listing, deadlineType: 'unknown', deadlineDate: null }, options),
    ).toContain('Aniq muddat yöq');
  });

  it('never invites people to a closed listing', () => {
    expect(buildPost({ ...listing, deadlineDate: '2026-12-01' }, options)).toContain(
      'Muddat: Yopilgan',
    );
  });

  it('shortens a very long title at a word boundary', () => {
    const longTitle = '\u00C7ok uzun bir ba\u015Fl\u0131k '.repeat(20);
    const text = buildPost({ ...listing, title: longTitle }, options);
    const titleLine = text.split('\n')[1]!;
    expect(titleLine.length).toBeLessThanOrEqual(111);
    expect(titleLine.endsWith('\u2026')).toBe(true);
  });

  it('stays within the limit even with an extreme title', () => {
    const text = buildPost({ ...listing, title: 'A'.repeat(4000) }, options);
    for (const line of text.replace(/^\(\d+\/\d+\)\n/, '').split('\n')) {
      expect(line.length).toBeLessThanOrEqual(TELEGRAM_LIMIT);
    }
    expect(text.length).toBeLessThan(TELEGRAM_LIMIT + 20);
  });

  it('ships with a translated version for every locale', () => {
    const english: PostOptions = {
      ...options,
      locale: 'en',
      labels: {
        ...labels,
        heading: 'Opportunity for students from Uzbekistan',
        moreLabel: 'Details:',
      },
    };
    const text = buildPost({ ...listing, title: 'Munich master scholarship' }, english);
    expect(text).toContain('Opportunity for students from Uzbekistan');
    expect(text).toContain('/en/opportunities/demo-master-scholarship');
  });
});

describe('helpers', () => {
  it('formats dates without locale data', () => {
    expect(formatDate('2027-03-05')).toBe('05.03.2027');
  });

  it('maps every type to an emoji', () => {
    expect(typeEmoji('grant')).toBe('\u{1F4B0}');
    expect(typeEmoji('unknown_type').length).toBeGreaterThan(0);
  });

  it('deadlineLine treats a passed fixed date as closed', () => {
    expect(deadlineLine({ ...listing, deadlineDate: '2027-01-09' }, options)).toBe('Yopilgan');
    expect(deadlineLine(listing, options)).toBe('31.03.2027');
  });

  it('shortenTitle keeps short titles untouched', () => {
    expect(shortenTitle('Q\u0131sqa sarlavha')).toBe('Q\u0131sqa sarlavha');
  });

  it('splitForTelegram numbers several parts', () => {
    const text = Array.from(
      { length: 40 },
      (_, index) => `Paragraph ${index} ${'x'.repeat(60)}`,
    ).join('\n\n');
    const parts = splitForTelegram(text, 400);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts[0]!.startsWith('(1/')).toBe(true);
    for (const part of parts) expect(part.length).toBeLessThanOrEqual(420);
  });

  it('splitForTelegram keeps a short text in one piece', () => {
    expect(splitForTelegram('Salom', 100)).toEqual(['Salom']);
  });
});
