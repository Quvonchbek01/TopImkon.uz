import { PlaceholderScreen } from '@/components/layout/placeholder-screen';
import { pageMetadata } from '@/lib/i18n/metadata';
import type { LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('pages.terms');

export default function TermsPage({ params }: { params: LocaleParams }) {
  return <PlaceholderScreen params={params} namespace="pages.terms" />;
}
