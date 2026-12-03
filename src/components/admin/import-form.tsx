'use client';

import { CheckCircle2, Download, FileUp, Loader2, Upload, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { checkDuplicatesAction, commitImportAction } from '@/lib/admin/import-actions';
import { parseCsv } from '@/lib/import/csv';
import { checkHeader, parseImportFile, type ParsedRow } from '@/lib/import/parse';
import { CSV_COLUMNS } from '@/lib/import/parse';
import type { AdminActionResult } from '@/lib/admin/types';

/**
 * CSV import (PROJECT_SPEC.md section 6, Stage 10): pick a file, see a row-by-row
 * preview with errors and possible duplicates, then import only valid rows as
 * drafts. The browser parses for the preview; the server re-validates before it
 * writes anything.
 */

type Preview =
  | { state: 'idle' }
  | { state: 'error'; error: 'empty' | 'unclosed_quote' | 'too_large' | 'missing_columns' }
  | {
      state: 'ready';
      text: string;
      total: number;
      valid: number;
      rows: ParsedRow[];
      duplicates: Record<string, boolean>;
    };

const MAX_BYTES = 3 * 1024 * 1024;
const PREVIEW_ROWS = 50;

export function ImportForm({ locale }: { locale: string }) {
  const t = useTranslations('admin.import');
  const tErrors = useTranslations('admin.import.errors');
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview>({ state: 'idle' });
  const [result, setResult] = useState<
    (AdminActionResult & { imported?: number; skipped?: number }) | null
  >(null);
  const [checking, startCheck] = useTransition();
  const [saving, startSave] = useTransition();

  async function onFile(file: File) {
    setResult(null);
    if (file.size > MAX_BYTES) {
      setPreview({ state: 'error', error: 'too_large' });
      return;
    }

    const text = await file.text();
    const parsed = parseCsv(text);
    if (!parsed.ok) {
      setPreview({ state: 'error', error: parsed.error });
      return;
    }

    const header = checkHeader(parsed.header);
    if (header.missing.length > 0) {
      setPreview({ state: 'error', error: 'missing_columns' });
      return;
    }

    const summary = parseImportFile(parsed.header, parsed.rows);
    const slugs = summary.rows.flatMap((row) => (row.data ? [row.data.slug] : []));

    startCheck(async () => {
      const duplicates = await checkDuplicatesAction(slugs);
      const duplicateCount = Object.values(duplicates).filter(Boolean).length;
      setPreview({
        state: 'ready',
        text,
        total: summary.total,
        valid: summary.valid - duplicateCount,
        rows: summary.rows.map((row) =>
          row.slug && duplicates[row.slug]
            ? {
                ...row,
                data: null,
                errors: [
                  ...row.errors,
                  { column: 'slug', code: 'duplicate_listing' as const, value: row.slug },
                ],
              }
            : row,
        ),
        duplicates,
      });
    });
  }

  function commit() {
    if (preview.state !== 'ready') return;
    startSave(async () => {
      setResult(await commitImportAction(preview.text));
    });
  }

  const busy = checking || saving;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <a href={`/${locale}/admin/import/template/template`} download>
            <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t('downloadTemplate')}
          </a>
        </Button>
        <Button asChild variant="ghost">
          <a href={`/${locale}/admin/import/template/sample`} download>
            <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t('downloadSample')}
          </a>
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">{t('formatHint')}</p>
      <p className="font-mono text-xs text-muted-foreground">{CSV_COLUMNS.join(', ')}</p>

      <div>
        <label htmlFor="import-file" className="mb-1.5 block text-sm font-semibold text-foreground">
          {t('fileLabel')}
        </label>
        <input
          ref={inputRef}
          id="import-file"
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onFile(file);
          }}
          className="block w-full rounded-md border border-input bg-card px-3 py-2 text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-teal-100 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-teal-700"
        />
        <p className="mt-1 text-xs text-muted-foreground">{t('fileHint')}</p>
      </div>

      {checking ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
          <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.75} />
          {t('checking')}
        </p>
      ) : null}

      {preview.state === 'error' ? (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
        >
          {tErrors(preview.error)}
        </p>
      ) : null}

      {preview.state === 'ready' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold text-foreground">
              {t('summary', { total: preview.total, valid: preview.valid })}
            </p>
            {preview.total - preview.valid > 0 ? (
              <p className="text-sm font-semibold text-destructive">
                {t('invalidCount', { count: preview.total - preview.valid })}
              </p>
            ) : null}
          </div>

          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-peach-50 text-left">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t('columns.row')}</th>
                  <th className="px-3 py-2 font-semibold">{t('columns.slug')}</th>
                  <th className="px-3 py-2 font-semibold">{t('columns.status')}</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.slice(0, PREVIEW_ROWS).map((row) => (
                  <RowPreview key={row.line} row={row} />
                ))}
              </tbody>
            </table>
          </div>

          {preview.rows.length > PREVIEW_ROWS ? (
            <p className="text-xs text-muted-foreground">
              {t('moreRows', { count: preview.rows.length - PREVIEW_ROWS })}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={commit} disabled={busy || preview.valid === 0}>
              {saving ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Upload aria-hidden="true" className="size-4" strokeWidth={1.75} />
              )}
              {saving ? t('importing') : t('commit', { count: preview.valid })}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setPreview({ state: 'idle' });
                if (inputRef.current) inputRef.current.value = '';
              }}
              disabled={busy}
            >
              {t('reset')}
            </Button>
          </div>
        </div>
      ) : null}

      {result ? (
        result.ok ? (
          <div role="status" className="rounded-md bg-teal-100 p-4 text-sm text-teal-700">
            <p className="flex items-center gap-2 font-semibold">
              <CheckCircle2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
              {t('resultTitle', { count: result.imported ?? 0 })}
            </p>
            <p className="mt-1">
              {t('resultBody')}
              {result.skipped ? ` ${t('resultSkipped', { count: result.skipped })}` : ''}
            </p>
            <a
              href={`/${locale}/admin/listings?status=draft`}
              className="mt-2 inline-block font-semibold underline underline-offset-4"
            >
              {t('openDrafts')}
            </a>
          </div>
        ) : (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
          >
            <XCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            {t(`resultErrors.${result.error}`)}
          </p>
        )
      ) : null}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <FileUp aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {t('draftNote')}
      </p>
    </div>
  );
}

function RowPreview({ row }: { row: ParsedRow }) {
  const t = useTranslations('admin.import');
  const tColumns = useTranslations('admin.import.fields');
  const tCodes = useTranslations('admin.import.codes');

  const ok = row.data !== null;

  return (
    <tr className="border-t border-border align-top">
      <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{row.line}</td>
      <td className="px-3 py-2 font-mono text-xs">
        {row.slug ?? <span className="text-destructive">{t('noSlug')}</span>}
      </td>
      <td className="px-3 py-2">
        {ok ? (
          <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
            <CheckCircle2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t('ok')}
          </span>
        ) : (
          <ul className="space-y-1">
            {row.errors.map((error, index) => (
              <li
                key={`${error.column}-${error.code}-${index}`}
                className="text-xs text-destructive"
              >
                <span className="font-semibold">
                  {tColumns.has(error.column) ? tColumns(error.column) : error.column}
                </span>
                {': '}
                {tCodes(error.code)}
                {error.value ? <span className="font-mono"> ({error.value})</span> : null}
              </li>
            ))}
          </ul>
        )}
      </td>
    </tr>
  );
}
