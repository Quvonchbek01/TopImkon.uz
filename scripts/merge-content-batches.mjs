import fs from 'node:fs';

/**
 * Merges several verified content batches into ONE import file.
 *
 * Usage: node scripts/merge-content-batches.mjs <out.csv> <in1.csv> <in2.csv> ...
 *
 * Rules kept from the manual batches: the header comes from the first file, rows
 * are copied verbatim, duplicates (by slug) keep only the first row, and rows
 * whose deadline already passed are dropped so the site never shows a dead call.
 */

const [outPath, ...inputs] = process.argv.slice(2);
if (!outPath || inputs.length === 0) {
  console.error('usage: node scripts/merge-content-batches.mjs <out.csv> <in...>');
  process.exit(1);
}

/** Minimal RFC-4180 parser: quoted cells may contain commas and newlines. */
function parseCsv(input) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') {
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
const today = new Date().toISOString().slice(0, 10);

let header = null;
const seen = new Set();
const kept = [];
const dropped = [];
const skipped = [];

for (const file of inputs) {
  const [fileHeader, ...body] = parseCsv(fs.readFileSync(file, 'utf8'));
  if (!header) header = fileHeader;
  if (fileHeader.length !== header.length || fileHeader.join() !== header.join()) {
    throw new Error(`${file}: header does not match the first file`);
  }
  const index = Object.fromEntries(header.map((h, i) => [h, i]));
  for (const cells of body) {
    if (!cells.length || cells.every((c) => !c.trim())) continue;
    const slug = cells[index.slug];
    if (seen.has(slug)) {
      skipped.push(`${slug} (duplicate)`);
      continue;
    }
    const deadline = cells[index.deadline_date];
    if (deadline && deadline < today) {
      dropped.push(`${slug} (${deadline})`);
      continue;
    }
    seen.add(slug);
    kept.push(cells);
  }
}

const merged = [header, ...kept].map((cells) => cells.map(quote).join(',')).join('\n') + '\n';
fs.writeFileSync(outPath, merged, 'utf8');
console.log(JSON.stringify({ out: outPath, rows: kept.length, skipped, dropped }, null, 2));
