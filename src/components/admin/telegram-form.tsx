'use client';

import { Check, Copy, Loader2, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import {
  generatePostsAction,
  type Candidate,
  type GeneratedPost,
} from '@/lib/admin/telegram-actions';
import { MAX_POSTS } from '@/lib/admin/telegram-limits';
import type { PostLocale } from '@/lib/telegram/post';
import { TELEGRAM_LIMIT } from '@/lib/telegram/post';

/**
 * Telegram post generator (PROJECT_SPEC.md section 11, Stage 10): pick up to
 * five published listings, choose the language, generate the ready text and
 * copy it in one tap. The owner pastes it into the channel by hand.
 */
export function TelegramForm({ candidates }: { candidates: Candidate[] }) {
  const t = useTranslations('admin.telegram');
  const [selected, setSelected] = useState<string[]>([]);
  const [locale, setLocale] = useState<PostLocale>('uz');
  const [posts, setPosts] = useState<GeneratedPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle(id: string) {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= MAX_POSTS) return current;
      return [...current, id];
    });
  }

  function generate() {
    setError(null);
    startTransition(async () => {
      const result = await generatePostsAction(selected, locale);
      if (!result.ok) {
        setError(result.error);
        setPosts([]);
        return;
      }
      setPosts(result.posts);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="post-locale" className="text-sm font-semibold text-foreground">
          {t('localeLabel')}
        </label>
        <select
          id="post-locale"
          value={locale}
          onChange={(event) => setLocale(event.target.value as PostLocale)}
          className="h-11 rounded-md border border-input bg-card px-3 text-base text-foreground"
        >
          <option value="uz">{t('locales.uz')}</option>
          <option value="ru">{t('locales.ru')}</option>
          <option value="en">{t('locales.en')}</option>
        </select>
        <p className="text-sm text-muted-foreground">
          {t('selected', { count: selected.length, max: MAX_POSTS })}
        </p>
      </div>

      {candidates.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
          {t('noCandidates')}
        </p>
      ) : (
        <div className="max-h-96 overflow-y-auto rounded-lg border border-border bg-card">
          <ul className="divide-y divide-border">
            {candidates.map((candidate) => {
              const checked = selected.includes(candidate.id);
              const disabled = !checked && selected.length >= MAX_POSTS;
              return (
                <li key={candidate.id}>
                  <label
                    className={`flex min-h-11 cursor-pointer items-start gap-3 p-3 text-sm ${disabled ? 'opacity-50' : 'hover:bg-brand-50'}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggle(candidate.id)}
                      className="mt-1 size-4 shrink-0 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-foreground">
                        {candidate.title}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {candidate.typeLabel} · {candidate.organization || '—'}
                        {candidate.deadlineDate ? ` · ${candidate.deadlineDate}` : ''}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={generate} disabled={pending || selected.length === 0}>
          {pending ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <Send aria-hidden="true" className="size-4" strokeWidth={1.75} />
          )}
          {pending ? t('generating') : t('generate')}
        </Button>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
        >
          {error === 'invalid' ? t('errors.invalid') : t('errors.failed')}
        </p>
      ) : null}

      {posts.length > 0 ? (
        <ul className="space-y-4">
          {posts.map((post) => (
            <li key={post.id}>
              <PostCard slug={post.slug} text={post.text} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PostCard({ slug, text }: { slug: string; text: string }) {
  const t = useTranslations('admin.telegram');
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard denied: the text stays selectable below.
    }
  }

  const tooLong = text.length > TELEGRAM_LIMIT;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs text-muted-foreground">{slug}</p>
        <div className="flex items-center gap-2">
          <span
            className={`text-xs tabular-nums ${tooLong ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}
          >
            {t('length', { count: text.length, limit: TELEGRAM_LIMIT })}
          </span>
          <Button type="button" size="sm" variant={copied ? 'secondary' : 'primary'} onClick={copy}>
            {copied ? (
              <Check aria-hidden="true" className="size-4" strokeWidth={2} />
            ) : (
              <Copy aria-hidden="true" className="size-4" strokeWidth={1.75} />
            )}
            {copied ? t('copied') : t('copy')}
          </Button>
        </div>
      </div>
      <textarea
        readOnly
        value={text}
        aria-label={t('postLabel', { slug })}
        rows={Math.min(14, text.split('\n').length + 2)}
        className="mt-2 w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground"
      />
    </div>
  );
}
