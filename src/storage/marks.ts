import { newReviewItem, rate } from '../core/review';
import type { ReviewItem, ReviewStatus, Segment } from '../core/types';
import { addStats, deleteReview, getReview, localDate, putReview, recKey } from './db';

/**
 * Mark, re-rate or unmark a segment for review. A rating of an item that is
 * already in the queue counts as a review in the statistics.
 */
export async function setMark(docId: string, seg: Pick<Segment, 'id' | 'text' | 'prompt' | 'clip'>, lang: string, status: ReviewStatus | null, today = localDate()): Promise<ReviewItem | null> {
  const key = recKey(docId, seg.id);
  const existing = await getReview(key);
  if (status === null) {
    if (existing) await deleteReview(key);
    return null;
  }
  const item = existing ? rate(existing, status, today) : newReviewItem(docId, seg, lang, status, today);
  await putReview(item);
  if (existing && existing.lastReviewed !== today) await addStats({ reviews: 1 });
  return item;
}
