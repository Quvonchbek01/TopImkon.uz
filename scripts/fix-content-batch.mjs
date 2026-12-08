import fs from 'node:fs';

/**
 * Fixes content batches for the admin import:
 *
 *  1. `deadline_type = other` is not a valid taxonomy value → becomes `unknown`.
 *  2. A summary longer than 400 characters is trimmed to the last complete
 *     sentence that still fits (the importer rejects the row otherwise).
 *
 * Usage: node scripts/fix-content-batch.mjs <file.csv> [...]
 */
const MAX_SUMMARY = 400;
const SUMMARY_COLUMNS = ['summary_uz', 'summary_ru', 'summary_en'];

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

/** Cuts at a sentence end inside the limit, else at a word boundary. */
function shorten(text) {
  if (text.length <= MAX_SUMMARY) return text;
  const window = text.slice(0, MAX_SUMMARY + 1);
  const sentenceEnd = Math.max(window.lastIndexOf('. '), window.lastIndexOf('! '), window.lastIndexOf('? '));
  if (sentenceEnd > MAX_SUMMARY * 0.5) return window.slice(0, sentenceEnd + 1).trim();
  const wordEnd = window.lastIndexOf(' ');
  return `${window.slice(0, wordEnd > 0 ? wordEnd : MAX_SUMMARY).trim()}…`;
}

for (const file of process.argv.slice(2)) {
  const [header, ...body] = parseCsv(fs.readFileSync(file, 'utf8'));
  const index = Object.fromEntries(header.map((name, i) => [name, i]));
  let shortened = 0;
  let deadlineFixes = 0;

  for (const cells of body) {
    if (!cells.length) continue;
    if (index.deadline_type !== undefined && cells[index.deadline_type].trim() === 'other') {
      cells[index.deadline_type] = 'unknown';
      deadlineFixes += 1;
    }
    for (const column of SUMMARY_COLUMNS) {
      const at = index[column];
      if (at === undefined) continue;
      const before = cells[at];
      const after = shorten(before);
      if (after !== before) {
        cells[at] = after;
        shortened += 1;
      }
    }
  }

  fs.writeFileSync(file, [header, ...body].map((cells) => cells.map(quote).join(',')).join('\n') + '\n', 'utf8');
  console.log(`${file}: summaries shortened ${shortened}, deadline_type fixed ${deadlineFixes}`);
}
