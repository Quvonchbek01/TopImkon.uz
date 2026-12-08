import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';

import { htmlLang, routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  // The route code (`uz_cyrl`) is what the URL and the app use…
  const code = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    // …but ICU needs a valid BCP 47 tag; `uz_cyrl` makes every Intl call throw
    // "Invalid language tag". Plurals and dates still follow Uzbek rules.
    locale: htmlLang[code],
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
