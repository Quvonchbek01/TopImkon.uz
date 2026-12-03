'use client';

import { CheckCircle2, CircleHelp, ThumbsDown, ThumbsUp, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { checkEligibility } from '@/lib/eligibility/check-eligibility';
import { Link } from '@/lib/i18n/navigation';
import { todayInTimeZone } from '@/lib/date';
import { useCurrentUserProfile } from '@/lib/profile/use-current-user-profile';
import { cn } from '@/lib/utils';

/** The listing fields `checkEligibility` reads (the detail row shape). */
type EligibilityOpportunity = {
  education_levels: string[];
  nationality_rule: string;
  nationality_countries: string[];
  language_requirements: unknown;
  min_gpa: number | null;
  gpa_scale: number | null;
  age_min: number | null;
  age_max: number | null;
  fields_of_study: string[];
  deadline_type: string;
  deadline_date: string | null;
};

const ICONS = {
  pass: ThumbsUp,
  fail: ThumbsDown,
  unknown: CircleHelp,
} as const;

const TONE = {
  pass: 'bg-teal-100 text-teal-700',
  fail: 'bg-berry-100 text-berry-600',
  unknown: 'bg-sunflower-100 text-sunflower-800',
} as const;

/** Reason keys with their own sentence; the rest fall back to the state word. */
const KNOWN_REASONS = new Set([
  'profile_missing',
  'level_mismatch',
  'not_listed',
  'excluded',
  'score_below_minimum',
  'no_certificate',
  'below_minimum',
  'outside_age_range',
  'field_mismatch',
  'closed',
]);

/**
 * The overall badge (DESIGN.md 6.2): Eligible / Likely / Not eligible. Shown
 * only for a user with a profile and never for a closed listing.
 */
function OverallBadge({ status }: { status: 'eligible' | 'likely' | 'not_eligible' }) {
  const t = useTranslations('eligibility');
  const variant = status === 'eligible' ? 'teal' : status === 'likely' ? 'sunflower' : 'berry';
  const Icon = status === 'eligible' ? CheckCircle2 : status === 'likely' ? CircleHelp : XCircle;

  return (
    <Badge variant={variant} size="lg">
      <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {t(`badge.${status}`)}
    </Badge>
  );
}

function ProgressRing({ value, total, label }: { value: number; total: number; label: string }) {
  const size = 64;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? value / total : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      className="shrink-0"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-border"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${circumference * ratio} ${circumference}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="text-teal-700"
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        className="fill-foreground text-sm font-extrabold tabular-nums"
        aria-hidden="true"
      >
        {value}/{total}
      </text>
    </svg>
  );
}

/**
 * Eligibility checklist (DESIGN.md 6.7): a progress ring plus one row per
 * criterion with its pass / fail / unknown state and a short explanation.
 * A guest sees a sign-up prompt instead of the personalised list; the section
 * keeps its height so the layout does not jump when the profile arrives.
 */
export function EligibilityChecklist({ opportunity }: { opportunity: EligibilityOpportunity }) {
  const t = useTranslations('eligibility');
  const profile = useCurrentUserProfile();

  if (profile === undefined) {
    return (
      <section
        aria-busy="true"
        aria-label={t('title')}
        className="animate-pulse rounded-lg border border-border bg-card p-5"
      >
        <div className="flex items-center gap-4">
          <div className="size-16 shrink-0 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-32 rounded-sm bg-muted" />
            <div className="h-4 w-48 rounded-sm bg-muted" />
          </div>
        </div>
      </section>
    );
  }

  if (profile === null) {
    return (
      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-lg font-bold text-foreground">{t('title')}</h2>
        <p className="mt-2 max-w-[55ch] text-sm leading-6 text-muted-foreground">
          {t('signupPrompt')}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href="/auth/signup">{t('signupCta')}</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/auth/login">{t('loginCta')}</Link>
          </Button>
        </div>
      </section>
    );
  }

  const result = checkEligibility({ profile, opportunity, today: todayInTimeZone() });
  const pending = result.criteria.filter((criterion) => criterion.status !== 'pass');
  const total = result.criteria.length;

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-4">
        <ProgressRing
          value={result.counts.pass}
          total={total}
          label={t('meets', { count: result.counts.pass, total })}
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-foreground">{t('title')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('meets', { count: result.counts.pass, total })}
          </p>
          <div className="mt-2">
            <OverallBadge status={result.status} />
          </div>
        </div>
      </div>

      {pending.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 rounded-md bg-teal-100 px-3 py-2 text-sm font-semibold text-teal-700">
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
          {t('allMet')}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {pending.map((criterion) => {
            const Icon = ICONS[criterion.status];
            return (
              <li key={criterion.key} className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full',
                    TONE[criterion.status],
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
                </span>
                <div className="min-w-0 text-sm leading-6">
                  <p className="font-semibold text-foreground">{t(`criteria.${criterion.key}`)}</p>
                  <p className="text-muted-foreground">
                    {KNOWN_REASONS.has(criterion.reason)
                      ? t(`reasons.${criterion.reason}`)
                      : t(criterion.status)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {result.status !== 'eligible' || pending.length > 0 ? (
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href="/profile">{t('completeProfile')}</Link>
        </Button>
      ) : null}
    </section>
  );
}
