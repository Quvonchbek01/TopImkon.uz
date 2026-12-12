/**
 * Locale URLs that moved and must keep working forever (ARCHITECTURE.md §14).
 *
 * Two codes predate the current ones, and both are still in the Google index
 * and in shared links. A dead link is what removes a page from search, so each
 * prefix is 308-redirected to the URL that exists today:
 *  - `/uz_cyrl*`     -> `/uz-Cyrl*`  (underscore is not a valid BCP 47 tag)
 *  - `/uz-Latn-UZ*`  -> `/uz*`       (the `htmlLang` remap once leaked into
 *                                     every `Link` href; those URLs answered
 *                                     404, which dropped the pages from search)
 *
 * The mapping is a pure function so it can be unit-tested; `proxy.ts` only
 * turns the result into a response.
 */
const LEGACY_LOCALE_REDIRECTS: ReadonlyArray<{ pattern: RegExp; replacement: string }> = [
  { pattern: /^\/uz_cyrl(?=\/|$)/, replacement: '/uz-Cyrl' },
  { pattern: /^\/uz-Latn-UZ(?=\/|$)/, replacement: '/uz' },
];

/** The current path for a legacy locale path, or `null` when nothing moved. */
export function legacyLocalePath(pathname: string): string | null {
  for (const { pattern, replacement } of LEGACY_LOCALE_REDIRECTS) {
    if (pattern.test(pathname)) return pathname.replace(pattern, replacement);
  }
  return null;
}
