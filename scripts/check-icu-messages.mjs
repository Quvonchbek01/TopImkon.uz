/**
 * Finds messages that next-intl/ICU cannot parse: unbalanced braces, invalid
 * placeholder names, and rich-text tags that were transliterated away.
 */
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) files.push('src/messages/uz-Cyrl.json');

function walk(value, path, out) {
  if (typeof value === 'string') {
    out.push([path, value]);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => walk(item, `${path}[${i}]`, out));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) walk(child, path ? `${path}.${key}` : key, out);
  }
}

for (const file of files) {
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  const entries = [];
  walk(json, '', entries);
  const problems = [];
  for (const [key, value] of entries) {
    const opens = (value.match(/\{/g) ?? []).length;
    const closes = (value.match(/\}/g) ?? []).length;
    if (opens !== closes) problems.push({ key, issue: 'brace balance', value });
    for (const match of value.matchAll(/\{([^{}]*)\}/g)) {
      if (!/^[a-zA-Z0-9_]+$/.test(match[1])) problems.push({ key, issue: `placeholder "${match[1]}"`, value });
    }
    // Translocated rich-text tags look like <ýñ> / <я> instead of <link>.
    for (const match of value.matchAll(/<([^>\s/]+)/g)) {
      if (!/^[a-zA-Z]+$/.test(match[1])) problems.push({ key, issue: `tag <${match[1]}>`, value });
    }
    if (/<[a-zA-Z][^>]*>/.test(value) && !value.includes(`</`)) {
      problems.push({ key, issue: 'unclosed rich-text tag', value });
    }
  }
  console.log(file, problems.length === 0 ? 'OK' : JSON.stringify(problems.slice(0, 12), null, 2));
}
