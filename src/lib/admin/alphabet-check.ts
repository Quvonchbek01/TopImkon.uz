/**
 * Old Uzbek orthography check (law No. O‘RQ-1184, AGENTS.md section 6).
 *
 * The admin form warns (never converts) when a translation still uses the old
 * forms (the modifier-apostrophe letters for o and g, plus "sh" and "ch").
 * "sh"/"ch" are real letter pairs in English, so they are only flagged in
 * Uzbek text; names like "Washington" are left alone. Pure and unit-tested.
 */

// Code points, so this file never spells the old forms itself.
const LETTER_O = String.fromCharCode(0x6f);
const LETTER_G = String.fromCharCode(0x67);
const MODIFIER_APOSTROPHE = String.fromCharCode(0x02bb);
const MODIFIER_LETTER_APOSTROPHE = String.fromCharCode(0x02bc);

function isLetter(char: string): boolean {
  return char.toUpperCase() !== char.toLowerCase();
}

function containsOldLetters(text: string): string | null {
  const lower = text.toLowerCase();
  for (let index = 0; index < lower.length; index += 1) {
    const char = lower[index];
    const next = lower[index + 1];

    if (char === MODIFIER_APOSTROPHE || char === MODIFIER_LETTER_APOSTROPHE) {
      return text[index] ?? null;
    }
    if (next === "'" && (char === LETTER_O || char === LETTER_G)) {
      return text.slice(index, index + 2);
    }
  }
  return null;
}

/** Words that legitimately contain "sh"/"ch" even in Uzbek text. */
const EXEMPT = new Set(['washington', 'chicago', 'chile', 'china', 'shanxi', 'shanghai']);

/** The first word that still uses the old "sh"/"ch" digraphs. */
function firstDigraph(text: string, exempt: Set<string>): string | null {
  const lower = text.toLowerCase();

  for (let index = 0; index < lower.length; index += 1) {
    const pair = lower.slice(index, index + 2);
    if (pair !== 'sh' && pair !== 'ch') continue;

    // Walk back and forward over letters to get the whole word.
    let start = index;
    while (start > 0 && isLetter(lower[start - 1]!)) start -= 1;
    let end = index + 2;
    while (end < lower.length && isLetter(lower[end]!)) end += 1;

    const word = lower.slice(start, end);
    if (exempt.has(word)) continue;
    return text.slice(start, end);
  }
  return null;
}

export type OldAlphabetProblem = {
  /** `letters` = old apostrophe letters; `digraph` = sh/ch. */
  kind: 'letters' | 'digraph';
  /** The first offending snippet, for the warning text. */
  sample: string;
};

/**
 * Returns the problems found in one text field. Empty means clean. The check is
 * a hint for the editor, not a validator: the text saves either way.
 */
export function findOldAlphabet(
  text: string | null | undefined,
  locale: string,
): OldAlphabetProblem[] {
  if (!text) return [];

  const problems: OldAlphabetProblem[] = [];

  const letters = containsOldLetters(text);
  if (letters) problems.push({ kind: 'letters', sample: letters });

  if (locale === 'uz') {
    const digraph = firstDigraph(text, EXEMPT);
    if (digraph) problems.push({ kind: 'digraph', sample: digraph });
  }

  return problems;
}

/** Runs the check over every translatable field of one locale. */
export function findOldAlphabetInFields(
  locale: string,
  fields: { title: string; short_summary: string | null; description_md: string | null },
): string[] {
  const hits: string[] = [];
  for (const [field, value] of Object.entries(fields)) {
    for (const problem of findOldAlphabet(value, locale)) {
      hits.push(`${field}:${problem.kind}`);
    }
  }
  return [...new Set(hits)];
}
