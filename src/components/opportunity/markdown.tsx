import {
  parseMarkdown,
  safeHref,
  type InlineNode,
  type MarkdownBlock,
} from '@/lib/opportunity/markdown';

function renderInline(nodes: InlineNode[], keyPrefix: string) {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case 'strong':
        return (
          <strong key={key} className="font-bold text-foreground">
            {node.value}
          </strong>
        );
      case 'em':
        return (
          <em key={key} className="italic">
            {node.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            className="tabular-nums rounded-sm bg-muted px-1 py-0.5 font-mono text-sm"
          >
            {node.value}
          </code>
        );
      case 'link': {
        const href = safeHref(node.href);
        if (!href) return <span key={key}>{node.value}</span>;
        return (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="font-semibold text-brand-500 underline underline-offset-2 hover:text-brand-700"
          >
            {node.value}
          </a>
        );
      }
      default:
        return <span key={key}>{node.value}</span>;
    }
  });
}

function renderBlock(block: MarkdownBlock, index: number) {
  const key = `b-${index}`;
  switch (block.type) {
    case 'heading':
      return block.level === 2 ? (
        <h2 key={key} className="mt-8 text-xl font-extrabold text-foreground">
          {renderInline(block.nodes, key)}
        </h2>
      ) : (
        <h3 key={key} className="mt-6 text-lg font-bold text-foreground">
          {renderInline(block.nodes, key)}
        </h3>
      );
    case 'list': {
      const items = block.items.map((item, i) => (
        <li key={`${key}-${i}`} className="pl-1">
          {renderInline(item.nodes, `${key}-${i}`)}
        </li>
      ));
      return block.ordered ? (
        <ol key={key} className="mt-4 list-decimal space-y-1.5 pl-6 text-base leading-7">
          {items}
        </ol>
      ) : (
        <ul key={key} className="mt-4 list-disc space-y-1.5 pl-6 text-base leading-7">
          {items}
        </ul>
      );
    }
    case 'code':
      return (
        <pre
          key={key}
          className="mt-4 overflow-x-auto rounded-md bg-muted p-4 font-mono text-sm text-foreground"
        >
          <code>{block.value}</code>
        </pre>
      );
    default:
      return (
        <p key={key} className="mt-4 text-base leading-7">
          {renderInline(block.nodes, key)}
        </p>
      );
  }
}

/**
 * Renders a listing's Markdown description safely. Only the supported block
 * and inline types produce elements; every text value passes through React's
 * escaping, so no raw HTML from a listing can run.
 */
export function Markdown({ source }: { source: string | null | undefined }) {
  const blocks = parseMarkdown(source);
  if (blocks.length === 0) return null;
  return <div className="text-foreground">{blocks.map(renderBlock)}</div>;
}
