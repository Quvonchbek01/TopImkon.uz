import { getTranslations } from 'next-intl/server';

import { ListingForm, type ListingFormValues } from '@/components/admin/listing-form';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.listingForm', { index: false, follow: false });

const EMPTY: ListingFormValues = {
  id: null,
  slug: '',
  organization_name: '',
  type: 'scholarship_master',
  country: 'UZ',
  region: 'central_asia',
  city: '',
  is_remote: false,
  is_hybrid: false,
  funding_type: 'unknown',
  funding_details: '',
  stipend_amount: '',
  currency: '',
  deadline_type: 'unknown',
  deadline_date: '',
  typical_month: '',
  start_date: '',
  duration_months: '',
  education_levels: [],
  fields_of_study: [],
  nationality_rule: 'open_to_all',
  nationality_countries: [],
  min_gpa: '',
  gpa_scale: '',
  age_min: '',
  age_max: '',
  required_documents: [],
  application_url: '',
  source_url: '',
  status: 'draft',
  translations: {
    uz: { title: '', short_summary: '', description_md: '', benefits: '', how_to_apply: '' },
    ru: { title: '', short_summary: '', description_md: '', benefits: '', how_to_apply: '' },
    en: { title: '', short_summary: '', description_md: '', benefits: '', how_to_apply: '' },
  },
};

/** Create a listing. New rows start as a draft, the honest default. */
export default async function AdminNewListingPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('admin.listingForm');

  return (
    <div>
      <h2 className="text-xl font-extrabold text-foreground">{t('newTitle')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('newSubtitle')}</p>
      <div className="mt-6">
        <ListingForm locale={locale} initial={EMPTY} />
      </div>
    </div>
  );
}
