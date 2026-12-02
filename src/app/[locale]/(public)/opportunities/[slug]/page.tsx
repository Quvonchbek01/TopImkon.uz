import { PlaceholderScreen } from '@/components/layout/placeholder-screen';
import { pageMetadata } from '@/lib/i18n/metadata';

type OpportunityParams = Promise<{ locale: string; slug: string }>;

export const generateMetadata = pageMetadata('pages.opportunity');

/** The real listing page (key facts, eligibility, apply) arrives in Stage 7. */
export default function OpportunityPage({ params }: { params: OpportunityParams }) {
  return <PlaceholderScreen params={params} namespace="pages.opportunity" />;
}
