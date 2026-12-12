import { InfoPage } from '@/components/layout/info-page';
import { pageMetadataAt } from '@/lib/i18n/metadata';

export const generateMetadata = pageMetadataAt('pages.privacy', '/privacy');

export default function PrivacyPage() {
  return <InfoPage namespace="pages.privacy" />;
}
