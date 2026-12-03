import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/button';
import { Link } from '@/lib/i18n/navigation';

/**
 * The listing was not found, removed, or never published (PROJECT_SPEC.md 4.8).
 * It replaces the page file so a draft slug is a real 404 instead of a page
 * with a generic title.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.opportunity');
  return {
    title: t('notFound'),
    description: t('notFoundBody'),
    robots: { index: false, follow: false },
  };
}

export default async function OpportunityNotFound() {
  const t = await getTranslations('pages.opportunity');

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col items-start gap-3 px-4 py-20 sm:px-6 lg:px-8">
      <p aria-hidden="true" className="font-mono text-sm font-bold text-muted-foreground">
        404
      </p>
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('notFound')}
      </h1>
      <p className="max-w-[52ch] text-muted-foreground">{t('notFoundBody')}</p>
      <Button asChild size="lg" className="mt-3">
        <Link href="/explore">{t('backToExplore')}</Link>
      </Button>
    </div>
  );
}
