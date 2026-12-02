import { PlaceholderScreen } from '@/components/layout/placeholder-screen';
import { pageMetadata } from '@/lib/i18n/metadata';
import type { LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('pages.saved');

export default function SavedPage({ params }: { params: LocaleParams }) {
  return <PlaceholderScreen params={params} namespace="pages.saved" />;
}
