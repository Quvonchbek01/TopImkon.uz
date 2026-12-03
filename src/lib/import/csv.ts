/**
 * A small, strict RFC 4180 CSV parser (Stage 10, PROJECT_SPEC.md section 6).
 * It handles quoted fields, escaped quotes (`""`), commas and newlines inside
 * quotes, CRLF and LF line endings, and a UTF-8 BOM. Rows keep their 1-based
 * line number so the error preview can point at the right place.
 */

export type CsvRow = {
  /** 1-based line where the record starts (the header is line 1). */
  line: number;
  cells: string[];
};

export type CsvParseResult =
  | { ok: true; header: string[]; rows: CsvRow[]; headerLine: number }
  | { ok: false; error: 'empty' | 'unclosed_quote'; line: number };

const MAX_ROWS = 5000;

/**
 * The comment marker. Comment lines are a file-level rule, not a cell rule:
 * the parser drops a line that starts with this mark and has no comma, so an
 * explanation that itself contains commas can never be read as data.
 */
export const COMMENT_MARK = ';;';

export function parseCsv(input: string): CsvParseResult {
  const text = input.replace(/^\uFEFF/, '');
  if (text.trim() === '') return { ok: false, error: 'empty', line: 1 };

  const records: CsvRow[] = [];
  let cells: string[] = [];
  let field = '';
  let inQuotes = false;
  let line = 1;
  let recordLine = 1;

  const pushField = () => {
    cells.push(field);
    field = '';
  };

  const pushRecord = () => {
    pushField();
    // Skip blank lines and a comment line (the template explains itself). A
    // comment has no comma, so it always parses as exactly one cell.
    const blank = cells.length === 1 && cells[0] === '';
    const comment = cells.length === 1 && (cells[0] ?? '').trimStart().startsWith(COMMENT_MARK);
    if (!blank && !comment) {
      records.push({ line: recordLine, cells });
    }
    cells = [];
    recordLine = line;
  };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]!;

    // At the start of a line, a comment runs to the end of the line, so a note
    // may contain commas and quotes without confusing the reader.
    if (!inQuotes && field === '' && cells.length === 0 && text.startsWith(COMMENT_MARK, index)) {
      while (index < text.length && text[index] !== '\n') index += 1;
      line += 1;
      recordLine = line;
      continue;
    }

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        if (char === '\n') line += 1;
        field += char;
      }
      continue;
    }

    if (char === '"' && field === '') {
      inQuotes = true;
      continue;
    }
    if (char === ',') {
      pushField();
      continue;
    }
    if (char === '\r') continue;
    if (char === '\n') {
      line += 1;
      pushRecord();
      recordLine = line;
      continue;
    }
    field += char;
  }

  if (inQuotes) return { ok: false, error: 'unclosed_quote', line: recordLine };
  if (field !== '' || cells.length > 0) pushRecord();

  if (records.length === 0) return { ok: false, error: 'empty', line: 1 };

  const header = records[0]!.cells.map((cell) => cell.trim().toLowerCase());
  const headerLine = records[0]!.line;

  const columns = header.length;
  const rows = records
    .slice(1, MAX_ROWS + 1)
    // Inside a quoted cell a line break is not a new record, so a data row can
    // span lines: drop only short records (notes, stray text), not long ones.
    .filter((record) => record.cells.length >= columns && (record.cells[0] ?? '').length > 0);

  return { ok: true, header, rows, headerLine };
}

/** Escapes one cell for the downloadable template. */
export function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Builds a CSV file with a UTF-8 BOM. The BOM goes at the very start of the
 * file (before any comment line), so Excel opens Uzbek letters correctly.
 */
export function buildCsv(header: string[], rows: (string | number | null)[][]): string {
  const lines = [header.map(csvCell).join(',')];
  for (const row of rows) lines.push(row.map(csvCell).join(','));
  return `${lines.join('\r\n')}\r\n`;
}

/** The full file: optional comment lines, then a BOM and the CSV body. */
export function buildCsvFile(
  comments: string,
  header: string[],
  rows: (string | number | null)[][],
): string {
  return `\uFEFF${comments ? `${comments}\r\n` : ''}${buildCsv(header, rows)}`;
}
