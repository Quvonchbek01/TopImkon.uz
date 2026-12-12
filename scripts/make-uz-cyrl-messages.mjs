import fs from 'node:fs';

/**
 * Generates `src/messages/uz-Cyrl.json` from `uz.json` (transliteration to the
 * Uzbek Cyrillic alphabet), then repairs the handful of spelling forms the
 * letter-by-letter pass cannot get right.
 *
 * Only values are changed; keys, ICU placeholders, URLs, emails and site names
 * stay as they are. Run: node scripts/make-uz-cyrl-messages.mjs
 */

/** Latin → Cyrillic, longest matches first. */
const PAIRS = [
  ['iy', 'ий'],
  ['ya', 'я'],
  ['ye', 'е'],
  ['yo', 'ё'],
  ['yu', 'ю'],
  ['Yo', 'Ё'],
  ['o‘', 'ў'],
  ['g‘', 'ғ'],
  ['O‘', 'Ў'],
  ['G‘', 'Ғ'],
  ['ö', 'ў'],
  ['ğ', 'ғ'],
  ['ş', 'ш'],
  ['ç', 'ч'],
  ['Ö', 'Ў'],
  ['Ğ', 'Ғ'],
  ['Ş', 'Ш'],
  ['Ç', 'Ч'],
  ['a', 'а'],
  ['b', 'б'],
  ['d', 'д'],
  ['e', 'е'],
  ['f', 'ф'],
  ['g', 'г'],
  ['h', 'ҳ'],
  ['i', 'и'],
  ['j', 'ж'],
  ['k', 'к'],
  ['l', 'л'],
  ['m', 'м'],
  ['n', 'н'],
  ['o', 'о'],
  ['p', 'п'],
  ['q', 'қ'],
  ['r', 'р'],
  ['s', 'с'],
  ['t', 'т'],
  ['u', 'у'],
  ['v', 'в'],
  ['x', 'х'],
  ['y', 'й'],
  ['z', 'з'],
  ['A', 'А'],
  ['B', 'Б'],
  ['D', 'Д'],
  ['E', 'Е'],
  ['F', 'Ф'],
  ['G', 'Г'],
  ['H', 'Ҳ'],
  ['I', 'И'],
  ['J', 'Ж'],
  ['K', 'К'],
  ['L', 'Л'],
  ['M', 'М'],
  ['N', 'Н'],
  ['O', 'О'],
  ['P', 'П'],
  ['Q', 'Қ'],
  ['R', 'Р'],
  ['S', 'С'],
  ['T', 'Т'],
  ['U', 'У'],
  ['V', 'В'],
  ['X', 'Х'],
  ['Y', 'Й'],
  ['Z', 'З'],
  ['’', 'ъ'],
  ['‘', 'ъ'],
  ["'", 'ъ'],
];

/** Word-level fixes applied after transliteration (Latin → Cyrillic). */
const WORD_FIXES = [
  // Impossible in Uzbek Cyrillic: no "ийя", no word-initial "й", no "йо".
  ['ийя', 'ия'],
  ['ийу', 'иу'],
  ['йордам', 'ёрдам'],
  ['йопинг', 'ёпинг'],
  ['йуклаш', 'юклаш'],
  ['йилдирма', 'йўқотиш'],
];

/** Whole words that must stay in Latin script. */
const KEEP_LATIN = [
  'TopImkon.uz',
  'TopImkon',
  'Telegram',
  'Google',
  'Supabase',
  'Netlify',
  'CERN',
  'DAAD',
  'EPFL',
  'KAUST',
  'Erasmus',
  'IELTS',
  'TOEFL',
  'GPA',
  'MEXT',
  'OSCE',
  'UNDP',
  'UNESCO',
  'Yale',
  'Harvard',
  'MIT',
  'Princeton',
  'Amherst',
  'Cambridge',
  'Oxford',
  'LinkedIn',
  'GitHub',
  'JSON',
  'PDF',
  'CSV',
  'CHF',
  'USD',
  'EUR',
  'PhD',
  'Aalto',
  'Chalmers',
  'DTU',
  'HKUST',
  'EPOS',
];

const escapeRe = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function transliterate(text) {
  const kept = [];
  const guard = (value) => {
    kept.push(value);
    return `\u0000${kept.length - 1}\u0000`;
  };
  const restore = (value) => value.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]);

  let out = text
    .replace(/\{[^{}]*\}/g, guard) // ICU placeholders
    .replace(/[^\s<>()]+@[^\s<>()]+/g, guard) // emails
    .replace(/https?:\/\/[^\s]+/g, guard) // URLs
    .replace(/<[^>]+>/g, guard); // rich-text markup

  for (const word of KEEP_LATIN) {
    out = out.replace(
      new RegExp(`(?<![\\p{L}])(?:${escapeRe(word)})(?![\\p{L}])`, 'gu'),
      (match) => guard(match),
    );
  }

  for (const [from, to] of PAIRS) out = out.split(from).join(to);
  return restore(out);
}

function fixWords(value) {
  let out = value;
  for (const [wrong, right] of WORD_FIXES) out = out.split(wrong).join(right);
  return out.replace(/йй/gu, 'й');
}

function walk(value) {
  if (typeof value === 'string') return fixWords(transliterate(value));
  if (Array.isArray(value)) return value.map(walk);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, child] of Object.entries(value)) out[key] = walk(child);
    return out;
  }
  return value;
}

const source = JSON.parse(fs.readFileSync('src/messages/uz.json', 'utf8'));
const target = walk(source);
fs.writeFileSync('src/messages/uz-Cyrl.json', `${JSON.stringify(target, null, 2)}\n`, 'utf8');
console.log(target.pages.about.title, '|', target.pages.home.title, '|', target.nav.home);
