import { Mail } from 'lucide-react';

import { InfoPage } from '@/components/layout/info-page';
import { pageMetadataAt } from '@/lib/i18n/metadata';

export const generateMetadata = pageMetadataAt('pages.contact', '/contact');

/** The one inbox the owner reads, shown as a real mailto link. */
const CONTACT_EMAIL = 'support@topimkon.uz';

export default function ContactPage() {
  return (
    <InfoPage namespace="pages.contact">
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className="mt-6 inline-flex w-fit items-center gap-2 rounded-md border border-border bg-card px-4 py-3 text-base font-semibold text-foreground shadow-card transition-[box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Mail aria-hidden="true" className="size-5 text-brand-500" strokeWidth={1.75} />
        {CONTACT_EMAIL}
      </a>
    </InfoPage>
  );
}
