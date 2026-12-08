import fs from 'node:fs';

/**
 * Rewrites a content batch to the EXACT 21-column import header the admin panel
 * accepts (CSV_COLUMNS in src/lib/import/parse.ts). Extra columns such as the
 * Cyrillic ones that the importer does not know yet are dropped, because the
 * importer rejects unknown columns. Their content is preserved in the original
 * file, so nothing is lost.
 *
 * Usage: node scripts/normalize-batch-header.mjs <in.csv> <out.csv>
 */
const [input, output] = process.argv.slice(2);
const COLUMNS = [
  'type',
  'organization',
  'slug',
  'country',
  'region',
  'city',
  'is_remote',
  'funding_type',
  'deadline_type',
  'deadline_date',
  'duration_months',
  'education_levels',
  'fields_of_study',
  'application_url',
  'source_url',
  'title_uz',
  'summary_uz',
  'title_ru',
  'summary_ru',
  'title_en',
  'summary_en',
];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const quote = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

const [header, ...body] = parseCsv(fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
const index = Object.fromEntries(header.map((name, i) => [name, i]));
const droppedColumns = header.filter((name) => name && !COLUMNS.includes(name));

const out = body
  .filter((cells) => cells.some((c) => c.trim()))
  .map((cells) => COLUMNS.map((column) => cells[index[column]] ?? ''));

fs.writeFileSync(output, [COLUMNS, ...out].map((cells) => cells.map(quote).join(',')).join('\n') + '\n', 'utf8');

console.log(JSON.stringify({ output, rows: out.length, droppedColumns }, null, 2));
