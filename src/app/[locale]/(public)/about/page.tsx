import { InfoPage } from '@/components/layout/info-page';
import { pageMetadata } from '@/lib/i18n/metadata';

export const generateMetadata = pageMetadata('pages.about');

export default function AboutPage() {
  return <InfoPage namespace="pages.about" />;
}
