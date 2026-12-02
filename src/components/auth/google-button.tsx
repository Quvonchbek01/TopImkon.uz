import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/button';
import { googleAction } from '@/lib/auth/actions';

/** Server-rendered Google button; the action redirects to the provider. */
export async function GoogleButton({ locale, next }: { locale: string; next: string }) {
  const t = await getTranslations('auth');

  return (
    <form action={googleAction}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />
      <Button type="submit" variant="outline" size="lg" className="w-full">
        {t('google')}
      </Button>
    </form>
  );
}
