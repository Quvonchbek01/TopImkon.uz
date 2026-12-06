'use client';

import { Bookmark, ChevronDown, LogIn, LogOut, Monitor, Moon, Sun, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';

import { useTheme } from '@/components/theme/theme-provider';
import { signOutAction } from '@/lib/auth/actions';
import { Link } from '@/lib/i18n/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/saved', labelKey: 'saved', icon: Bookmark },
  { href: '/profile', labelKey: 'profile', icon: User },
] as const;

/** Theme choices shown inside the menu on small screens (the header button is
 *  hidden below `sm`, so this is the only way to switch theme on a phone). */
const themeOptions = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Monitor },
] as const;

type AccountUser = {
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
};

/**
 * Avatar menu (DESIGN.md v2 section 5). A disclosure pattern is used instead of
 * `role="menu"` so nothing promises arrow-key navigation we do not implement.
 */
export function AccountMenu({ locale, user }: { locale: string; user: AccountUser | null }) {
  const t = useTranslations('nav');
  const tAuth = useTranslations('auth');
  const tTheme = useTranslations('theme');
  const { theme, setTheme } = useTheme();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const label = user?.name ?? user?.email ?? null;
  const initial = (label?.trim().charAt(0) ?? '').toUpperCase();
  const showAvatar = Boolean(user?.avatarUrl) && !imageFailed;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t('account')}
        className="inline-flex h-11 items-center gap-1 rounded-md px-1 text-foreground hover:bg-accent"
      >
        {showAvatar ? (
          // The URL comes from the OAuth provider; next/image would need a
          // remote allowlist and image quota for a 36px avatar.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user?.avatarUrl ?? ''}
            alt=""
            width={36}
            height={36}
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="size-9 rounded-full object-cover"
          />
        ) : (
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-sm font-extrabold text-brand-700">
            {initial || <User aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'hidden size-4 text-muted-foreground transition-transform sm:block',
            open && 'rotate-180',
          )}
          strokeWidth={1.75}
        />
      </button>

      {open ? (
        <div
          id={menuId}
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 rounded-md border border-border bg-popover p-1.5 text-popover-foreground shadow-raised"
        >
          {user ? (
            <div className="px-3 pb-2 pt-2">
              <p className="truncate text-sm font-bold text-foreground">
                {user.name ?? user.email}
              </p>
              {user.email && user.name ? (
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              ) : null}
            </div>
          ) : (
            <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('account')}
            </p>
          )}

          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-sm px-3 text-sm font-semibold text-foreground hover:bg-accent"
                >
                  <item.icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  {t(item.labelKey)}
                </Link>
              </li>
            ))}
          </ul>

          {/* Theme switch for phones: the header button is hidden below `sm`. */}
          <div className="sm:hidden">
            <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {tTheme('label')}
            </div>
            <div className="flex gap-1 px-1.5 pb-1.5">
              {themeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  aria-pressed={theme === option.value}
                  className={cn(
                    'flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-sm px-1 text-xs font-semibold',
                    theme === option.value
                      ? 'bg-tag-blue-bg text-tag-blue-fg'
                      : 'text-muted-foreground hover:bg-accent',
                  )}
                >
                  <option.icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  {tTheme(option.value)}
                </button>
              ))}
            </div>
          </div>

          <div className="my-1.5 border-t border-border" />

          {user ? (
            <form action={signOutAction}>
              <input type="hidden" name="locale" value={locale} />
              <button
                type="submit"
                className="flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-sm font-semibold text-foreground hover:bg-accent"
              >
                <LogOut aria-hidden="true" className="size-5" strokeWidth={1.75} />
                {tAuth('logout')}
              </button>
            </form>
          ) : (
            <div className="flex flex-col">
              <Link
                href="/auth/login"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center gap-3 rounded-sm px-3 text-sm font-semibold text-foreground hover:bg-accent"
              >
                <LogIn aria-hidden="true" className="size-5" strokeWidth={1.75} />
                {t('login')}
              </Link>
              <Link
                href="/auth/signup"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center gap-3 rounded-sm px-3 text-sm font-semibold text-foreground hover:bg-accent"
              >
                <User aria-hidden="true" className="size-5" strokeWidth={1.75} />
                {tAuth('signupLink')}
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
