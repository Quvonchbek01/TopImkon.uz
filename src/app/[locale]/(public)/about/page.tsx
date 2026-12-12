import { InfoPage } from '@/components/layout/info-page';
import { pageMetadataAt } from '@/lib/i18n/metadata';

export const generateMetadata = pageMetadataAt('pages.about', '/about');

export default function AboutPage() {
  return <InfoPage namespace="pages.about" />;
}
