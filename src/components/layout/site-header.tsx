import { Search } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { SearchForm } from '@/components/search/search-form';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { getSessionUser } from '@/lib/auth/session';
import { Link } from '@/lib/i18n/navigation';

import { AccountMenu } from './account-menu';
import { DesktopNav } from './desktop-nav';
import { LanguageSwitcher } from './language-switcher';
import { Logo } from './logo';

/**
 * Sticky top bar (DESIGN.md v2 section 5).
 * Mobile: logo, search icon, language, avatar.
 * Desktop: logo, nav links, centred search field, language, theme, avatar menu.
 */
export async function SiteHeader() {
  const locale = await getLocale();
  const t = await getTranslations('search');
  const user = await getSessionUser();

  const metadata = user?.user_metadata ?? {};
  const name =
    (typeof metadata.full_name === 'string' ? metadata.full_name : null) ??
    (typeof metadata.name === 'string' ? metadata.name : null);
  // Google sets `picture`; the signup trigger copies it to `avatar_url`.
  // Only http(s) URLs are rendered, never arbitrary metadata strings.
  const rawAvatar =
    (typeof metadata.avatar_url === 'string' ? metadata.avatar_url : null) ??
    (typeof metadata.picture === 'string' ? metadata.picture : null);
  const avatarUrl = rawAvatar && /^https?:\/\//.test(rawAvatar) ? rawAvatar : null;
  const account = user ? { email: user.email ?? null, name, avatarUrl } : null;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Logo />
        <DesktopNav className="ml-2 hidden lg:block" />

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <SearchForm locale={locale} id="header-search" className="hidden w-64 md:flex xl:w-80" />

          <Button asChild variant="ghost" size="icon" className="md:hidden">
            <Link href="/explore" aria-label={t('label')}>
              <Search aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Link>
          </Button>

          <LanguageSwitcher />
          <div className="hidden sm:flex">
            <ThemeToggle />
          </div>
          <AccountMenu locale={locale} user={account} />
        </div>
      </div>
    </header>
  );
}
