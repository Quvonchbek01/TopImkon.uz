'use client';

import { Check, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';

type ShareButtonProps = {
  title: string;
  /** Icon-only button for the sticky mobile bar. */
  compact?: boolean;
};

/**
 * Share button for the detail page (PROJECT_SPEC.md section 10). Uses the
 * Web Share API when the browser offers it and falls back to copying the link.
 */
export function ShareButton({ title, compact = false }: ShareButtonProps) {
  const t = useTranslations('pages.opportunity');
  const [copied, setCopied] = useState(false);

  async function onShare() {
    const url = window.location.href;

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // The user dismissed the sheet; fall back to copy.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard denied; the link is still visible in the address bar.
    }
  }

  const label = copied ? t('copied') : t('share');
  const icon = copied ? (
    <Check aria-hidden="true" className="size-5" strokeWidth={1.75} />
  ) : (
    <Share2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
  );

  if (compact) {
    return (
      <Button
        variant="outline"
        size="icon"
        onClick={onShare}
        aria-label={label}
        title={label}
        className="size-14 shrink-0"
      >
        {icon}
      </Button>
    );
  }

  return (
    <Button variant="outline" onClick={onShare}>
      {icon}
      {label}
    </Button>
  );
}
