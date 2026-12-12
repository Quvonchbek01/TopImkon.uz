import { InfoPage } from '@/components/layout/info-page';
import { pageMetadataAt } from '@/lib/i18n/metadata';

export const generateMetadata = pageMetadataAt('pages.terms', '/terms');

export default function TermsPage() {
  return <InfoPage namespace="pages.terms" />;
}
