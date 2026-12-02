'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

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

  function add() {
    setItems((current) => [...current, { test: 'ielts' }]);
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="language_certificates" value={JSON.stringify(items)} />

      {items.map((item, index) => (
        <div
          key={`${item.test}-${index}`}
          className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_110px_150px_auto]"
        >
          <label className="sr-only" htmlFor={`cert-test-${index}`}>
            {t('certificateTest')}
          </label>
          <select
            id={`cert-test-${index}`}
            value={item.test}
            onChange={(event) => update(index, { test: event.target.value })}
            className="h-11 rounded-md border border-input bg-card px-3 text-sm text-foreground"
          >
            {TEST_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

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
            onChange={(event) => update(index, { expires_on: event.target.value || undefined })}
            className="h-11"
          />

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
      ))}

      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {t('addCertificate')}
      </Button>
    </div>
  );
}
