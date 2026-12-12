import { serializeJsonLd } from '@/lib/seo/json-ld';

/**
 * Renders one `application/ld+json` block. `serializeJsonLd` escapes `<`, so no
 * translated string can close the script element early.
 */
export function JsonLd({ value }: { value: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(value) }}
    />
  );
}
