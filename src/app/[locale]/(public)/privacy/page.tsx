import { InfoPage } from '@/components/layout/info-page';
import { pageMetadata } from '@/lib/i18n/metadata';

export const generateMetadata = pageMetadata('pages.privacy');

export default function PrivacyPage() {
  return <InfoPage namespace="pages.privacy" />;
}
