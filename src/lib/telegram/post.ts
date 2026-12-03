/**
 * Telegram post texts (PROJECT_SPEC.md section 11, Stage 10). Pure functions:
 * the caller passes values that are already translated, so every fixed word of
 * the template lives in the message files (new Uzbek alphabet) and this module
 * stays testable without a translator.
 */

export type PostLocale = 'uz' | 'ru' | 'en';

export type PostLabels = {
  heading: string;
  deadlineLabel: string;
  fundingLabel: string;
  locationLabel: string;
  rolling: string;
  noDeadline: string;
  closed: string;
  duration: (months: number) => string;
  /** Line that introduces the link, e.g. "Batafsil:". */
  moreLabel: string;
};

export type PostListing = {
  slug: string;
  /** The listing type picks the emoji of the post. */
  type: string;
  title: string;
  organization: string;
  /** `YYYY-MM-DD` for a fixed deadline. */
  deadlineDate: string | null;
  deadlineType: string;
  funding: string;
  /** City/country or the remote label. */
  location: string;
  durationMonths: number | null;
};

export type PostOptions = {
  locale: PostLocale;
  labels: PostLabels;
  /** `https://topimkon.uz` (no trailing slash). */
  siteUrl: string;
  /** Today as `YYYY-MM-DD` in Asia/Tashkent; used for "closed". */
  today: string;
  /** Soft limit per message part; below Telegram's 4096 on purpose. */
  maxLength?: number;
};

/** Telegram's hard cap per message; the generator stays well below it. */
export const TELEGRAM_LIMIT = 4096;
const FALLBACK_LIMIT = 3500;

/** Emoji for the listing type; the post needs no image to make sense. */
const TYPE_EMOJI: Record<string, string> = {
  internship: '💼',
  summer_school: '🏕️',
  scholarship_bachelor: '🎓',
  scholarship_master: '🎓',
  scholarship_phd: '🎓',
  exchange: '✈️',
  fellowship: '🤝',
  research_program: '🔬',
  grant: '💰',
  competition: '🏆',
  conference: '🎤',
  volunteering: '🌱',
  job_entry: '💼',
  course: '📚',
};

const FALLBACK_EMOJI = '\u2728';

export function typeEmoji(type: string): string {
  return TYPE_EMOJI[type] ?? FALLBACK_EMOJI;
}

function daysBetween(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

/** Formats a `YYYY-MM-DD` date as `DD.MM.YYYY` without locale data. */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year}`;
}

/** Shortens a title to whole words; never cuts inside a word. */
export function shortenTitle(title: string, max = 110): string {
  const clean = title.trim().replace(/\s+/g, ' ');
  if (clean.length <= max) return clean;

  const words = clean.split(' ');
  let result = '';
  for (const word of words) {
    const next = result ? `${result} ${word}` : word;
    if (next.length > max - 1) break;
    result = next;
  }
  const base = result || clean.slice(0, max - 1).trimEnd();
  return `${base}\u2026`;
}

/**
 * The deadline line. A passed date is "Closed" so a post drafted from an old
 * row never invites people to an opportunity that already ended.
 */
export function deadlineLine(listing: PostListing, options: PostOptions): string {
  if (listing.deadlineType === 'fixed' && listing.deadlineDate) {
    if (daysBetween(options.today, listing.deadlineDate) < 0) return options.labels.closed;
    return formatDate(listing.deadlineDate);
  }
  if (listing.deadlineType === 'rolling') return options.labels.rolling;
  return options.labels.noDeadline;
}

/**
 * Splits the text into parts that fit `limit`, preferring paragraph breaks and
 * then line breaks; several parts are numbered "1/3" so they read in order on
 * the channel.
 */
export function splitForTelegram(text: string, limit: number): string[] {
  if (text.length <= limit) return [text];

  const paragraphs = text.split('\n\n');
  const chunks: string[] = [];
  let current = '';

  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = '';
  };

  for (const paragraph of paragraphs) {
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;
    if (candidate.length <= limit) {
      current = candidate;
      continue;
    }

    flush();
    if (paragraph.length <= limit) {
      current = paragraph;
      continue;
    }

    // A single long paragraph: pack its lines, then hard-split any long line.
    for (const line of paragraph.split('\n')) {
      const lineCandidate = current ? `${current}\n${line}` : line;
      if (lineCandidate.length <= limit) {
        current = lineCandidate;
        continue;
      }
      flush();
      if (line.length <= limit) {
        current = line;
        continue;
      }
      let rest = line;
      while (rest.length > limit) {
        chunks.push(rest.slice(0, limit));
        rest = rest.slice(limit);
      }
      current = rest;
    }
  }
  flush();

  if (chunks.length <= 1) return chunks;
  return chunks.map((chunk, index) => `(${index + 1}/${chunks.length})\n${chunk}`);
}

/** Builds the ready-to-paste post for one listing. */
export function buildPost(listing: PostListing, options: PostOptions): string {
  const limit = Math.min(options.maxLength ?? FALLBACK_LIMIT, TELEGRAM_LIMIT);
  const labels = options.labels;
  const emoji = typeEmoji(listing.type);
  const lines: string[] = [
    `${emoji} ${labels.heading}`,
    shortenTitle(listing.title),
    listing.organization,
    '',
    `\u{1F4C5} ${labels.deadlineLabel}: ${deadlineLine(listing, options)}`,
    `\u{1F4B0} ${labels.fundingLabel}: ${listing.funding}`,
    `\u{1F4CD} ${labels.locationLabel}: ${listing.location}`,
  ];

  if (listing.durationMonths) {
    lines.push(`\u23F3 ${labels.duration(listing.durationMonths)}`);
  }

  lines.push('');
  lines.push(
    `${labels.moreLabel} ${options.siteUrl}/${options.locale}/opportunities/${listing.slug}`,
  );

  return splitForTelegram(lines.join('\n'), limit).join('\n\n');
}
