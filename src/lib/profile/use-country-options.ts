'use client';

import { useMemo, useSyncExternalStore } from 'react';

import { countryName } from './options';

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Country names come from `Intl.DisplayNames`, whose ICU data can differ
 * between Node (SSR) and the browser. Rendering the codes on the server and the
 * localized names after hydration avoids a text mismatch.
 */
export function useCountryOptions(locale: string, codes: readonly string[]) {
  // `useSyncExternalStore` gives a hydration-safe "is this the client?" flag
  // without calling setState inside an effect.
  const isClient = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const key = [...new Set(codes)].join(',');

  return useMemo(
    () =>
      key
        .split(',')
        .filter(Boolean)
        .map((code) => ({
          value: code,
          label: isClient ? countryName(code, locale) : code,
        })),
    [key, locale, isClient],
  );
}
