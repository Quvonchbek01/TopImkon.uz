'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type LanguageCertificate = {
  test: string;
  score?: number;
  expires_on?: string;
};

const TEST_OPTIONS = [
  { value: 'ielts', label: 'IELTS' },
  { value: 'toefl_ibt', label: 'TOEFL iBT' },
  { value: 'duolingo', label: 'Duolingo' },
  { value: 'cefr', label: 'CEFR (1–6)' },
  { value: 'testdaf', label: 'TestDaF' },
  { value: 'topik', label: 'TOPIK' },
  { value: 'jlpt', label: 'JLPT' },
  { value: 'hsk', label: 'HSK' },
  { value: 'torfl', label: 'TORFL' },
  // `none` is a marker, not a certificate: the label is localized in render.
  { value: 'none', label: 'none' },
] as const;

/**
 * Add/remove rows for language certificates. The array is submitted as JSON in
 * one hidden field and validated again on the server.
 */
export function CertificatesField({ initial }: { initial: LanguageCertificate[] }) {
  const t = useTranslations('profile');
  const [items, setItems] = useState<LanguageCertificate[]>(initial);

  function update(index: number, patch: Partial<LanguageCertificate>) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }

  function remove(index: number) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  /** `none` replaces the list: "I have no certificate" is a single choice. */
  function updateTest(index: number, test: string) {
    setItems((current) => {
      if (test === 'none') return [{ test }];
      return current.map((item, itemIndex) =>
        itemIndex === index ? { test, score: item.score, expires_on: item.expires_on } : item,
      );
    });
  }

  function add() {
    setItems((current) => [...current.filter((item) => item.test !== 'none'), { test: 'ielts' }]);
  }

  const hasNone = items.some((item) => item.test === 'none');

  return (
    <div className="space-y-3">
      <input type="hidden" name="language_certificates" value={JSON.stringify(items)} />

      {items.map((item, index) => {
        const isNone = item.test === 'none';

        return (
          <div
            key={`${item.test}-${index}`}
            className={cn(
              'grid gap-2 rounded-md border border-border p-3',
              isNone ? 'sm:grid-cols-[1fr_auto]' : 'sm:grid-cols-[1fr_110px_150px_auto]',
            )}
          >
            <label className="sr-only" htmlFor={`cert-test-${index}`}>
              {t('certificateTest')}
            </label>
            <select
              id={`cert-test-${index}`}
              value={item.test}
              onChange={(event) => updateTest(index, event.target.value)}
              className="h-11 rounded-md border border-input bg-card px-3 text-sm text-foreground"
            >
              {TEST_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value === 'none' ? t('noTest') : option.label}
                </option>
              ))}
            </select>

            {isNone ? null : (
              <>
                <label className="sr-only" htmlFor={`cert-score-${index}`}>
                  {t('certificateScore')}
                </label>
                <Input
                  id={`cert-score-${index}`}
                  type="number"
                  step="0.5"
                  min={0}
                  placeholder={t('certificateScore')}
                  value={item.score ?? ''}
                  onChange={(event) =>
                    update(index, {
                      score: event.target.value === '' ? undefined : Number(event.target.value),
                    })
                  }
                  className="h-11"
                />

                <label className="sr-only" htmlFor={`cert-expiry-${index}`}>
                  {t('certificateExpiry')}
                </label>
                <Input
                  id={`cert-expiry-${index}`}
                  type="date"
                  value={item.expires_on ?? ''}
                  onChange={(event) =>
                    update(index, { expires_on: event.target.value || undefined })
                  }
                  className="h-11"
                />
              </>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(index)}
              aria-label={t('remove')}
            >
              <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Button>
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" onClick={add} disabled={hasNone}>
        <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {t('addCertificate')}
      </Button>
    </div>
  );
}
