import type { Metadata } from 'next';
import { Instrument_Serif, Inter, Space_Grotesk } from 'next/font/google';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import { BottomTabs } from '@/components/layout/bottom-tabs';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { SkyBackground } from '@/components/layout/sky-background';
import { SiteStructuredData } from '@/components/seo/site-structured-data';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { htmlLang, routing, type Locale } from '@/lib/i18n/routing';
import { siteConfig } from '@/lib/site';
import { THEME_COLORS } from '@/lib/theme';
import { themeInitScript } from '@/lib/theme-script';

import '../globals.css';

/**
 * Type system of the design rebuild (animationdsgn.md §11.4). Next.js self-hosts
 * the files, so no request goes to Google at runtime. Inter carries the body/UI;
 * Space Grotesk carries the display headings; Instrument Serif is the italic
 * accent word in the hero. The `latin` subset includes U+02BB (ʻ) and U+02BC
 * (ʼ) used by Uzbek; `/dev/design` renders the glyph test.
 */
const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  variable: '--font-instrument-serif',
  display: 'swap',
});

/** Open Graph wants `language_TERRITORY` codes, not the bare locale codes. */
const OG_LOCALES: Record<Locale, string> = {
  uz: 'uz_UZ',
  'uz-Cyrl': 'uz_CYRL_UZ',
  ru: 'ru_RU',
  en: 'en_US',
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEME_COLORS.light },
    { media: '(prefers-color-scheme: dark)', color: THEME_COLORS.dark },
  ],
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: 'pages.home' });

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: `${siteConfig.name} — ${t('title')}`,
      template: `%s · ${siteConfig.domain}`,
    },
    description: t('subtitle'),
    applicationName: siteConfig.name,
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      locale: OG_LOCALES[locale],
      alternateLocale: routing.locales
        .filter((item) => item !== locale)
        .map((item) => OG_LOCALES[item]),
      title: `${siteConfig.name} — ${t('title')}`,
      description: t('subtitle'),
    },
    twitter: { card: 'summary_large_image' },
    // Rich-result directives: a large image preview and the full snippet help
    // the listing pages win the result — the professional default.
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
    // Phone/email autodetection mangles Uzbek numbers and addresses on mobile.
    formatDetection: { telephone: false, email: false, address: false },
    // Google Search Console ownership token (see .env.example); omitted when unset.
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
      : {}),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations('common');

  return (
    <html
      lang={htmlLang[locale]}
      dir="ltr"
      className={`${inter.variable} ${spaceGrotesk.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {/* Applies the saved theme before first paint to avoid a colour flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />

        {/* Organization + WebSite entities, once per page (lib/seo/structured-data). */}
        <SiteStructuredData locale={locale} />

        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            {/* Star-sky backdrop; sits below the content wrapper (`relative z-10`). */}
            <SkyBackground />

            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:font-bold focus:text-primary-foreground"
            >
              {t('skipToContent')}
            </a>

            {/* The mobile tab bar adds the safe-area inset, so the page reserves both.
                `relative z-10` keeps the whole page above the fixed sky canvas. */}
            <div className="relative z-10 flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
              <SiteHeader />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <SiteFooter />
            </div>

            <BottomTabs />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
