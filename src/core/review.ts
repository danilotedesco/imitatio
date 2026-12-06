import type { ReviewItem, ReviewStatus, Segment } from './types';

/**
 * Optional spaced review of segments the learner marked.
 *
 * The algorithm is deliberately simple and transparent:
 *   - Items sit on a ladder of intervals (days): 1, 3, 7, 14, 30.
 *   - "Needs practice"     → back to the first step (due tomorrow).
 *   - "Getting comfortable" → stay on the current step (same interval again).
 *   - "Comfortable"        → move one step up (longer interval), capped at 30 days.
 *   - Due dates are local calendar dates (YYYY-MM-DD), so time zones and
 *     daylight-saving changes cannot shift an item by a day.
 *   - Rating the same item twice on the same day replaces the earlier rating
 *     (it does not advance twice).
 *   - Missed reviews stay due; nothing is penalised. The next interval is
 *     counted from the day of the actual review.
 *
 * The intervals are illustrative defaults. They are not established optimal
 * intervals for pronunciation practice (see docs/PEDAGOGICAL_DESIGN.md).
 */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  needs: 'Needs practice',
  getting: 'Getting comfortable',
  comfortable: 'Comfortable',
};

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLocalDate(s: string): boolean {
  const m = DATE_RE.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** Calendar arithmetic on YYYY-MM-DD strings (UTC internally, so no DST effects). */
export function addDays(date: string, days: number): string {
  const m = DATE_RE.exec(date);
  if (!m) throw new Error(`Invalid date: ${date}`);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + Math.round(days)));
  return d.toISOString().slice(0, 10);
}

/** Whole days from a to b (b − a). */
export function daysBetween(a: string, b: string): number {
  const pa = DATE_RE.exec(a);
  const pb = DATE_RE.exec(b);
  if (!pa || !pb) return 0;
  return Math.round((Date.UTC(+pb[1], +pb[2] - 1, +pb[3]) - Date.UTC(+pa[1], +pa[2] - 1, +pa[3])) / 86400000);
}

function clampStep(step: number): number {
  if (!Number.isFinite(step)) return 0;
  return Math.min(REVIEW_INTERVALS.length - 1, Math.max(0, Math.round(step)));
}

/** Create a new review item for a segment the learner marked today. */
export function newReviewItem(docId: string, seg: Pick<Segment, 'id' | 'text' | 'prompt' | 'clip'>, lang: string, status: ReviewStatus, today: string, now = Date.now()): ReviewItem {
  const fresh: ReviewItem = {
    key: `${docId}:${seg.id}`,
    docId,
    segId: seg.id,
    text: seg.text,
    prompt: seg.prompt,
    clip: seg.clip,
    lang,
    status,
    step: 0,
    due: today,
    createdAt: now,
    reviews: 0,
  };
  return rate(fresh, status, today);
}

/**
 * Apply a learner rating given on `today`. Pure; returns a new item.
 * Same-day re-ratings are computed from the schedule before that day's first rating.
 */
export function rate(item: ReviewItem, status: ReviewStatus, today: string): ReviewItem {
  if (!isLocalDate(today)) throw new Error(`Invalid date: ${today}`);
  const sameDay = item.lastReviewed === today && !!item.base;
  const base = sameDay ? item.base! : { step: clampStep(item.step), due: item.due, status: item.status };
  // A brand-new item (never rated) starts at the bottom of the ladder.
  const firstEver = !sameDay && item.reviews === 0;
  let step: number;
  if (status === 'needs') step = 0;
  else if (status === 'getting') step = firstEver ? 0 : base.step;
  else step = firstEver ? 1 : base.step + 1;
  step = clampStep(step);
  return {
    ...item,
    status,
    step,
    due: addDays(today, REVIEW_INTERVALS[step]),
    lastReviewed: today,
    reviews: sameDay ? item.reviews : item.reviews + 1,
    base,
  };
}

/** Manual change of the due date (e.g. "review today" or "postpone"). */
export function reschedule(item: ReviewItem, due: string): ReviewItem {
  if (!isLocalDate(due)) throw new Error(`Invalid date: ${due}`);
  return { ...item, due };
}

export function isDue(item: ReviewItem, today: string): boolean {
  return item.due <= today;
}

/** Days overdue (0 when due today, negative when not yet due). */
export function overdueDays(item: ReviewItem, today: string): number {
  return daysBetween(item.due, today);
}

/** Due items first (most overdue first), then by due date. */
export function sortForReview(items: ReviewItem[], today: string): ReviewItem[] {
  return [...items].sort((a, b) => {
    const da = isDue(a, today) ? 0 : 1;
    const db = isDue(b, today) ? 0 : 1;
    return da - db || a.due.localeCompare(b.due) || a.createdAt - b.createdAt;
  });
}

/** Turn review items of one document into practice segments (text or audio clips). */
export function reviewSegments(items: ReviewItem[]): Segment[] {
  return items.map((it, i) => ({ id: it.segId, text: it.text, prompt: it.prompt, clip: it.clip, section: 0, paragraph: i }));
}
