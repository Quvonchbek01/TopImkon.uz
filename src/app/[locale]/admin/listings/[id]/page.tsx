import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { ListingForm, type ListingFormValues } from '@/components/admin/listing-form';
import { fetchListing } from '@/lib/admin/data';
import type { ListingDetail } from '@/lib/admin/data';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.listingForm', { index: false, follow: false });

type ListingParams = Promise<{ locale: string; id: string }>;

function toValues(listing: ListingDetail): ListingFormValues {
  const translations: ListingFormValues['translations'] = {};
  for (const row of listing.opportunity_translations) {
    translations[row.locale] = {
      title: row.title,
      short_summary: row.short_summary ?? '',
      description_md: row.description_md ?? '',
      benefits: row.benefits ?? '',
      how_to_apply: row.how_to_apply ?? '',
    };
  }

  return {
    id: listing.id,
    slug: listing.slug,
    organization_name: listing.organizations?.name ?? '',
    type: listing.type,
    country: listing.country ?? '',
    region: listing.region ?? '',
    city: listing.city ?? '',
    is_remote: listing.is_remote,
    is_hybrid: listing.is_hybrid,
    funding_type: listing.funding_type,
    funding_details: listing.funding_details ?? '',
    stipend_amount: listing.stipend_amount == null ? '' : String(listing.stipend_amount),
    currency: listing.currency ?? '',
    deadline_type: listing.deadline_type,
    deadline_date: listing.deadline_date ?? '',
    typical_month: listing.typical_month == null ? '' : String(listing.typical_month),
    start_date: listing.start_date ?? '',
    duration_months: listing.duration_months == null ? '' : String(listing.duration_months),
    education_levels: listing.education_levels,
    fields_of_study: listing.fields_of_study,
    nationality_rule: listing.nationality_rule,
    nationality_countries: listing.nationality_countries,
    min_gpa: listing.min_gpa == null ? '' : String(listing.min_gpa),
    gpa_scale: listing.gpa_scale == null ? '' : String(listing.gpa_scale),
    age_min: listing.age_min == null ? '' : String(listing.age_min),
    age_max: listing.age_max == null ? '' : String(listing.age_max),
    required_documents: listing.required_documents,
    application_url: listing.application_url,
    source_url: listing.source_url,
    status: listing.status === 'reported_hold' ? 'draft' : listing.status,
    translations,
  };
}

/** Edit one listing: everything about it in one form, save once. */
export default async function AdminListingEditPage({ params }: { params: ListingParams }) {
  const locale = await requireLocale(params);
  const { id } = await params;
  const t = await getTranslations('admin.listingForm');

  const listing = await fetchListing(id);
  if (!listing) notFound();

  return (
    <div>
      <h2 className="text-xl font-extrabold text-foreground">{t('editTitle')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t('editSubtitle', { slug: listing.slug })}
      </p>
      <div className="mt-6">
        <ListingForm locale={locale} initial={toValues(listing)} />
      </div>
    </div>
  );
}
