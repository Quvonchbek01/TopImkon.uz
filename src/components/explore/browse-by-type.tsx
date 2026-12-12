import { getTranslations } from 'next-intl/server';

import { Link } from '@/lib/i18n/navigation';
import { typeChipClass } from '@/lib/opportunity/type-color';
import { exploreTypePath } from '@/lib/opportunity/type-path';
import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';

/**
 * The type hub (DESIGN.md 6.3): one crawlable link per taxonomy type. It is the
 * internal-linking spine of the site — every type has its own indexable landing
 * page (`/explore/fellowship`), and Google discovers them through these real
 * links instead of the non-indexable `/explore?type=` query strings.
 */
export async function BrowseByType() {
  const t = await getTranslations();

  return (
    <nav aria-label={t('pages.explore.browseTitle')} className="mt-10 border-t border-border pt-8">
      <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
        {t('pages.explore.browseTitle')}
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
        {t('pages.explore.browseSubtitle')}
      </p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {OPPORTUNITY_TYPES.map((type) => (
          <li key={type}>
            <Link
              href={exploreTypePath(type)}
              className={`inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${typeChipClass(type)}`}
            >
              {t(`types.${type}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
