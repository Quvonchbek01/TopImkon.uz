import { describe, expect, it } from 'vitest';

import { parseInline, parseMarkdown, safeHref } from '@/lib/opportunity/markdown';

describe('parseInline', () => {
  it('keeps plain text as one node', () => {
    expect(parseInline('hello world')).toEqual([{ type: 'text', value: 'hello world' }]);
  });

  it('renders bold, italic and code', () => {
    const nodes = parseInline('**bold** and *italic* and `code`');
    expect(nodes).toHaveLength(5);
    expect(nodes[0]).toEqual({ type: 'strong', value: 'bold' });
    expect(nodes[1]).toEqual({ type: 'text', value: ' and ' });
    expect(nodes[2]).toEqual({ type: 'em', value: 'italic' });
    expect(nodes[3]).toEqual({ type: 'text', value: ' and ' });
    expect(nodes[4]).toEqual({ type: 'code', value: 'code' });
  });

  it('parses links', () => {
    const nodes = parseInline('Visit [our site](https://example.org) now');
    expect(nodes[1]).toEqual({ type: 'link', href: 'https://example.org', value: 'our site' });
  });

  it('keeps raw HTML as text (no injection)', () => {
    const nodes = parseInline('before <script>alert(1)</script> after');
    expect(nodes.every((node) => node.type === 'text')).toBe(true);
    expect(nodes.map((node) => (node.type === 'text' ? node.value : '')).join('')).toContain(
      '<script>',
    );
  });
});

describe('safeHref', () => {
  it('allows http(s) URLs only', () => {
    expect(safeHref('https://example.org')).toBe('https://example.org');
    expect(safeHref('http://example.org')).toBe('http://example.org');
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('data:text/html,x')).toBeNull();
  });
});

describe('parseMarkdown', () => {
  it('parses headings, paragraphs, lists and code', () => {
    const blocks = parseMarkdown(
      [
        '## About',
        '',
        'First paragraph with **bold**.',
        '',
        '- item one',
        '- item two',
        '',
        '1. step one',
        '2. step two',
        '',
        '```',
        'const x = 1;',
        '```',
      ].join('\n'),
    );

    expect(blocks[0]).toMatchObject({ type: 'heading', level: 2 });
    expect(blocks[1]).toMatchObject({ type: 'paragraph' });
    expect(blocks[2]).toMatchObject({ type: 'list', ordered: false });
    expect(blocks[3]).toMatchObject({ type: 'list', ordered: true });
    expect(blocks[4]).toMatchObject({ type: 'code', value: 'const x = 1;' });
  });

  it('returns [] for empty input', () => {
    expect(parseMarkdown(null)).toEqual([]);
    expect(parseMarkdown('')).toEqual([]);
  });

  it('merges consecutive paragraph lines', () => {
    const blocks = parseMarkdown('line one\nline two\n');
    expect(blocks[0]).toMatchObject({
      type: 'paragraph',
      nodes: [{ type: 'text', value: 'line one line two' }],
    });
  });
});
