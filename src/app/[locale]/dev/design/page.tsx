import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getStaff } from '@/lib/admin/access';
import {
  CONTRAST_PAIRS,
  PALETTE_GROUPS,
  TOKENS,
  contrastRatio,
  formatRatio,
} from '@/lib/design/tokens';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

/**
 * Stage 1 visual check page: tokens, components, the Uzbek glyph test and the
 * computed contrast table from DESIGN.md 2.7.
 *
 * Access (Stage 11): the design system is visible in development, or in
 * production to signed-in staff only (`admin` / `editor`). Everyone else gets
 * a 404, so the page is never a public surface before launch.
 */
export const dynamic = 'force-dynamic';

async function canViewDesignSystem(): Promise<boolean> {
  if (process.env.NODE_ENV !== 'production') return true;
  if (process.env.NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM === 'true') return true;
  return (await getStaff()) !== null;
}

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  const locale = await requireLocale(params);
  if (!(await canViewDesignSystem())) return {};

  const t = await getTranslations({ locale, namespace: 'pages.devDesign' });

  return {
    title: t('title'),
    description: t('description'),
    robots: { index: false, follow: false },
  };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-8 first:border-t-0 first:pt-0">
      <h2 className="text-xl font-extrabold tracking-tight text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Swatch({ token }: { token: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-3">
      <div
        className="h-14 w-full rounded-sm border border-border"
        style={{ backgroundColor: `var(${token})` }}
      />
      <code className="mt-2 block text-xs font-semibold text-foreground">{token}</code>
    </div>
  );
}

function ContrastTable({ theme, label }: { theme: 'light' | 'dark'; label: string }) {
  const tokens = TOKENS[theme];

  return (
    <div>
      <h3 className="text-base font-bold text-foreground">{label}</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="border-b border-border py-2 pr-3 font-semibold">Pair</th>
              <th className="border-b border-border py-2 pr-3 font-semibold">Ratio</th>
              <th className="border-b border-border py-2 font-semibold">AA</th>
            </tr>
          </thead>
          <tbody>
            {CONTRAST_PAIRS.map((pair) => {
              const foreground = tokens[pair.fg]!;
              const background = tokens[pair.bg]!;
              const ratio = contrastRatio(foreground, background);
              const pass = ratio >= 4.5;

              return (
                <tr key={pair.label}>
                  <td className="border-b border-border/60 py-2 pr-3">
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-block size-4 rounded-sm border border-border"
                        style={{ backgroundColor: background }}
                      />
                      <span className="font-medium text-foreground">{pair.label}</span>
                    </span>
                  </td>
                  <td className="tabular-nums border-b border-border/60 py-2 pr-3 text-muted-foreground">
                    {formatRatio(ratio)}
                  </td>
                  <td className="border-b border-border/60 py-2">
                    <Badge variant={pass ? 'teal' : 'berry'} size="sm">
                      {pass ? 'AA' : 'FAIL'}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default async function DesignPage({ params }: { params: LocaleParams }) {
  if (!(await canViewDesignSystem())) {
    notFound();
  }

  await requireLocale(params);
  const t = await getTranslations('dev');
  const tPage = await getTranslations('pages.devDesign');

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{tPage('title')}</h1>
        <p className="flex items-start gap-3 rounded-md border border-deadline-urgent-fg/30 bg-deadline-urgent-bg p-4 text-sm font-semibold text-deadline-urgent-fg">
          {t('warning')}
        </p>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{t('themeTitle')}</span>
          <ThemeToggle />
        </div>
      </header>

      {PALETTE_GROUPS.map((group) => (
        <Section key={group.titleKey} title={t(group.titleKey)}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {group.tokens.map((token) => (
              <Swatch key={token} token={token} />
            ))}
          </div>
        </Section>
      ))}

      <Section title={t('semanticTitle')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-border bg-success-bg p-4 text-sm font-semibold text-success">
            success
          </div>
          <div className="rounded-md border border-border bg-info-bg p-4 text-sm font-semibold text-info-fg">
            info
          </div>
          <div className="rounded-md border border-border bg-warning-bg p-4 text-sm font-semibold text-warning-fg">
            warning
          </div>
          <div className="rounded-md border border-border bg-destructive/10 p-4 text-sm font-semibold text-destructive">
            danger
          </div>
        </div>
      </Section>

      <Section title={t('typographyTitle')}>
        <div className="space-y-4 rounded-md border border-border bg-card p-5">
          <p className="text-4xl font-extrabold leading-[1.1] text-foreground">Display 32/38</p>
          <p className="text-3xl font-extrabold leading-tight text-foreground">H1 26/32</p>
          <p className="text-2xl font-bold leading-8 text-foreground">H2 21/28</p>
          <p className="text-lg font-bold leading-7 text-foreground">H3 18/26</p>
          <p className="text-base font-medium leading-6 text-foreground">Body 16/24</p>
          <p className="text-sm font-medium text-muted-foreground">Small 14/20</p>
          <p className="text-xs font-semibold text-muted-foreground">Caption 12/16</p>
        </div>
      </Section>

      <Section title={t('glyphTitle')}>
        <div className="rounded-md border border-border bg-card p-5">
          <p className="text-lg font-medium text-foreground">{t('glyphSample')}</p>
          <p className="mt-2 text-lg font-extrabold text-foreground">{t('glyphSample')}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t('glyphNote')}</p>
          {/* Old forms stay here on purpose: user content may still contain them. */}
          <p className="mt-4 text-sm text-muted-foreground">{t('glyphOldLabel')}</p>
          <p className="text-lg font-medium text-foreground">Oʻzbekiston, gʻoya, maʼlumot</p>
        </div>
      </Section>

      <Section title={t('buttonsTitle')}>
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-card p-5">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="inverse">Inverse</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section title={t('badgesTitle')}>
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-card p-5">
          <Badge>Neutral</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="orange">Orange</Badge>
          <Badge variant="teal">Teal</Badge>
          <Badge variant="sunflower">Sunflower</Badge>
          <Badge variant="plum">Plum</Badge>
          <Badge variant="espresso">Espresso</Badge>
          <Badge variant="berry">Berry</Badge>
          <Badge variant="urgent">Urgent</Badge>
          <Badge variant="soon">Soon</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="far">Far</Badge>
          <Badge variant="closed">Closed</Badge>
        </div>
      </Section>

      <Section title={t('cardsTitle')}>
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Nordic Master Scholarship</CardTitle>
            <p className="text-sm font-semibold text-muted-foreground">Demo Institute</p>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">Scholarship</Badge>
            <Badge variant="neutral">Fully funded</Badge>
            <Badge variant="soon">Closes in 9 days</Badge>
          </CardContent>
        </Card>
      </Section>

      <Section title={t('skeletonsTitle')}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="rounded-lg border border-border bg-card p-5">
              <Skeleton className="h-5 w-11/12" />
              <Skeleton className="mt-2 h-5 w-2/3" />
              <Skeleton className="mt-4 h-4 w-1/2" />
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('contrastTitle')}>
        <p className="mb-4 text-sm text-muted-foreground">{t('contrastNote')}</p>
        <div className="grid gap-8 lg:grid-cols-2">
          <ContrastTable theme="light" label={t('lightTheme')} />
          <ContrastTable theme="dark" label={t('darkTheme')} />
        </div>
      </Section>
    </div>
  );
}
