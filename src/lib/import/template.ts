/**
 * The downloadable import template and the 100-row sample (Stage 10). Both are
 * generated from one builder so the header, the example row and the test file
 * can never drift apart. A `#` comment line at the top explains the format; the
 * preview shows it as line 1 and the data starts on the line after the header.
 */

import { buildCsvFile } from '@/lib/import/csv';
import { buildInstructions } from '@/lib/import/instructions';
import { CSV_COLUMNS, type RowListing } from '@/lib/import/parse';

export const TEMPLATE_HEADER: string[] = [...CSV_COLUMNS];

/** Data rows of the template start on this line (comments, header, row). */
export const TEMPLATE_FIRST_DATA_LINE = 7;

/** Data rows of the 100-row sample start on this line. */
export const SAMPLE_FIRST_DATA_LINE = 8;

export function cells(listing: RowListing): (string | number | null)[] {
  const byLocale = (locale: 'uz' | 'uz_cyrl' | 'ru' | 'en') =>
    listing.translations.find((translation) => translation.locale === locale);

  const values: Record<string, string | number | null> = {
    type: listing.type,
    organization: listing.organization,
    slug: listing.slug,
    country: listing.country,
    region: listing.region,
    city: listing.city,
    is_remote: listing.is_remote ? 'true' : 'false',
    funding_type: listing.funding_type,
    deadline_type: listing.deadline_type,
    deadline_date: listing.deadline_date,
    duration_months: listing.duration_months,
    education_levels: listing.education_levels.join('|'),
    fields_of_study: listing.fields_of_study.join('|'),
    application_url: listing.application_url,
    source_url: listing.source_url,
    title_uz: byLocale('uz')?.title ?? '',
    summary_uz: byLocale('uz')?.short_summary ?? '',
    title_uz_cyrl: byLocale('uz_cyrl')?.title ?? '',
    summary_uz_cyrl: byLocale('uz_cyrl')?.short_summary ?? '',
    title_ru: byLocale('ru')?.title ?? '',
    summary_ru: byLocale('ru')?.short_summary ?? '',
    title_en: byLocale('en')?.title ?? '',
    summary_en: byLocale('en')?.short_summary ?? '',
  };

  return CSV_COLUMNS.map((column) => values[column] ?? null);
}

function exampleRow(slug: string, index: number): RowListing {
  return {
    slug,
    organization: 'Misol tashkiloti',
    type: 'scholarship_master',
    country: 'DE',
    region: 'europe',
    city: 'Munich',
    is_remote: false,
    funding_type: 'fully_funded',
    deadline_type: 'fixed',
    deadline_date: '2027-03-31',
    duration_months: 24,
    education_levels: ['bachelor'],
    fields_of_study: ['computer_science_it'],
    application_url: 'https://example.org/apply',
    source_url: 'https://example.org/source',
    translations: [
      { locale: 'uz', title: `Misol stipendiyasi ${index + 1}`, short_summary: 'Qısqa tavsif.' },
      { locale: 'en', title: `Example Scholarship ${index + 1}`, short_summary: 'Short summary.' },
    ],
  };
}

/** The template: comment lines, header and one filled example row. */
export function buildTemplate(locale: 'uz' | 'ru' | 'en' = 'uz'): string {
  return buildCsvFile(buildInstructions(locale), TEMPLATE_HEADER, [
    cells(exampleRow('example-master-scholarship', 0)),
  ]);
}

/** Data-row numbers (1-based, header excluded) that carry a deliberate error. */
export const SAMPLE_ERROR_ROWS = [7, 19, 33, 41, 55, 68, 82, 95] as const;

/** A 100-row sample with eight deliberate errors, used by the criterion 6 check. */
export function buildSampleCsv(locale: 'uz' | 'ru' | 'en' = 'uz'): string {
  const rows: RowListing[] = [];
  for (let index = 0; index < 100; index += 1) {
    const dataRow = index + 1;
    const row = exampleRow(`sample-listing-${String(dataRow).padStart(3, '0')}`, index);
    row.type = index % 3 === 0 ? 'summer_school' : index % 3 === 1 ? 'internship' : 'grant';
    row.deadline_type = index % 5 === 0 ? 'rolling' : 'fixed';
    row.deadline_date = row.deadline_type === 'fixed' ? `2027-0${(index % 8) + 1}-15` : null;

    switch (dataRow) {
      case 7:
        row.type = 'webinar'; // unknown type
        break;
      case 19:
        row.translations = []; // no title
        break;
      case 33:
        row.application_url = 'example.org/apply'; // not a URL
        break;
      case 41:
        row.deadline_date = '2027-13-45'; // impossible date
        break;
      case 55:
        row.slug = 'sample-listing-001'; // duplicate inside the file
        break;
      case 68:
        row.organization = ''; // required
        break;
      case 82:
        row.deadline_type = 'fixed';
        row.deadline_date = null; // fixed deadline without a date
        break;
      case 95:
        row.education_levels = ['diploma']; // unknown level
        break;
      default:
        break;
    }

    rows.push(row);
  }

  return buildCsvFile(buildInstructions(locale), TEMPLATE_HEADER, rows.map(cells));
}
