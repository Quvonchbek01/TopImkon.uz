import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';

import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  // The locale code is what the URL, the app and `Intl` all use. It must be a
  // valid BCP 47 tag (see `routing.ts`).
  const code = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    // Never remap this to a different BCP 47 tag: next-intl derives the
    // `Link`/`router` URL prefix from it, so a mismatch would send users to a
    // locale that the middleware does not recognise (client-side 404).
    locale: code,
    timeZone: 'Asia/Tashkent',
    messages: (await import(`../../messages/${code}.json`)).default,
    // A broken message must never crash a page or the build: log it, render the key.
    onError(error) {
      console.error(
        '[i18n]',
        code,
        error.code ?? 'ERROR',
        String(error.originalMessage ?? error.message).slice(0, 200),
      );
    },
    getMessageFallback({ key, namespace }) {
      return namespace ? `${namespace}.${key}` : key;
    },
  };
});
