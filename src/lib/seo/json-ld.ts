/**
 * Serialises a JSON-LD value for a `<script type="application/ld+json">` tag.
 *
 * `<` is escaped (and therefore so are `</script>` breaks) so a translated
 * string — a listing title, an organization name — can never close the script
 * element early. Every JSON-LD block in the app goes through this function.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
