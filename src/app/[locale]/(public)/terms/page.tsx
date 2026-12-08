import { InfoPage } from '@/components/layout/info-page';
import { pageMetadata } from '@/lib/i18n/metadata';

export const generateMetadata = pageMetadata('pages.terms');

export default function TermsPage() {
  return <InfoPage namespace="pages.terms" />;
}
