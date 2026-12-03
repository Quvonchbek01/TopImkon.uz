import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';

import { getStaff } from '@/lib/admin/access';
import { buildSampleCsv, buildTemplate } from '@/lib/import/template';

/**
 * Template downloads for the CSV import (Stage 10). Both go through the staff
 * check; the sample file is the 100-row acceptance file with eight deliberate
 * errors, the template has one filled example row.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string; kind: string }> },
) {
  const { locale, kind } = await params;
  await getTranslations({ locale, namespace: 'admin' });

  const staff = await getStaff();
  if (!staff)
    redirect(`/${locale}/auth/login?next=${encodeURIComponent(`/${locale}/admin/import`)}`);

  const postLocale = locale === 'ru' || locale === 'en' ? locale : 'uz';

  const file =
    kind === 'sample'
      ? { name: 'topimkon-import-sample.csv', body: buildSampleCsv(postLocale) }
      : kind === 'template'
        ? { name: 'topimkon-import-template.csv', body: buildTemplate(postLocale) }
        : null;

  if (!file) return new Response('Not found', { status: 404 });

  return new Response(file.body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${file.name}"`,
      'Cache-Control': 'no-store',
    },
  });
}
