/**
 * Minimal, safe Markdown for listing descriptions (PROJECT_SPEC.md section 10:
 * "sanitized markdown description"). The admin writes `description_md`; this
 * renders the small, safe subset we allow and escapes everything else, so no
 * raw HTML from a listing ever reaches the page.
 *
 * Supported: paragraphs, headings (h2/h3), bullet and numbered lists, links,
 * bold, italic, inline code. Anything else (images, tables, raw HTML) is
 * escaped and shown as plain text.
 */

export type InlineNode =
  | { type: 'text'; value: string }
  | { type: 'strong'; value: string }
  | { type: 'em'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; href: string; value: string };

/** Escapes HTML in raw text so no listing can inject markup. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Splits inline text into safe nodes. */
export function parseInline(value: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  // Tokenize `code`, **bold**, *italic* and [link](url) in one pass.
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(\[[^\]]+\]\([^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(value)) !== null) {
    const before = value.slice(lastIndex, match.index);
    if (before) nodes.push({ type: 'text', value: before });

    if (match[1]) {
      nodes.push({ type: 'code', value: match[1].slice(1, -1) });
    } else if (match[2]) {
      nodes.push({ type: 'strong', value: match[2].slice(2, -2) });
    } else if (match[3]) {
      nodes.push({ type: 'em', value: match[3].slice(1, -1) });
    } else if (match[4]) {
      const inner = match[4];
      const label = inner.slice(1, inner.indexOf(']('));
      const href = inner.slice(inner.indexOf('](') + 2, -1);
      nodes.push({ type: 'link', href, value: label });
    }
    lastIndex = pattern.lastIndex;
  }

  const tail = value.slice(lastIndex);
  if (tail) nodes.push({ type: 'text', value: tail });
  return nodes;
}

/** Only allow safe URL schemes in links. */
export function safeHref(href: string): string | null {
  if (/^https?:\/\/[^ ]+$/i.test(href)) return href;
  return null;
}

export type MarkdownBlock =
  | { type: 'paragraph'; nodes: InlineNode[] }
  | { type: 'heading'; level: 2 | 3; nodes: InlineNode[] }
  | { type: 'list'; ordered: boolean; items: { nodes: InlineNode[] }[] }
  | { type: 'code'; value: string };

/** Parses a full description into renderable blocks. */
export function parseMarkdown(source: string | null | undefined): MarkdownBlock[] {
  if (!source) return [];
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index]!;

    // Blank line: skip.
    if (line.trim() === '') {
      index += 1;
      continue;
    }

    // Heading (## or ###).
    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    if (heading) {
      const hashes = heading[1];
      const text = heading[2];
      blocks.push({
        type: 'heading',
        level: hashes && hashes.length === 2 ? 2 : 3,
        nodes: parseInline((text ?? '').trim()),
      });
      index += 1;
      continue;
    }

    // Fenced code block (```).
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index]!.trim().startsWith('```')) {
        codeLines.push(lines[index]!);
        index += 1;
      }
      index += 1; // skip closing fence
      blocks.push({ type: 'code', value: codeLines.join('\n') });
      continue;
    }

    // Bullet / numbered list.
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (bullet) {
      const items: { nodes: InlineNode[] }[] = [];
      items.push({ nodes: parseInline(bullet[1]!.trim()) });
      index += 1;
      while (index < lines.length) {
        const next = lines[index]!.match(/^\s*[-*]\s+(.+)$/);
        if (!next) break;
        items.push({ nodes: parseInline(next[1]!.trim()) });
        index += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    const numbered = line.match(/^\s*\d+\.\s+(.+)$/);
    if (numbered) {
      const items: { nodes: InlineNode[] }[] = [];
      items.push({ nodes: parseInline(numbered[1]!.trim()) });
      index += 1;
      while (index < lines.length) {
        const next = lines[index]!.match(/^\s*\d+\.\s+(.+)$/);
        if (!next) break;
        items.push({ nodes: parseInline(next[1]!.trim()) });
        index += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Plain paragraph.
    const paragraphLines: string[] = [line.trim()];
    index += 1;
    while (index < lines.length && lines[index]!.trim() !== '') {
      const next = lines[index]!.trim();
      if (
        /^\s*(#{2,3})\s+/.test(lines[index]!) ||
        /^\s*[-*]\s+/.test(lines[index]!) ||
        /^\s*\d+\.\s+/.test(lines[index]!)
      )
        break;
      paragraphLines.push(next);
      index += 1;
    }
    blocks.push({ type: 'paragraph', nodes: parseInline(paragraphLines.join(' ')) });
  }

  return blocks;
}
