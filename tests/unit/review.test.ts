import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isDue, isLocalDate, newReviewItem, overdueDays, rate, reschedule, reviewSegments, sortForReview, REVIEW_INTERVALS } from '../../src/core/review';

const seg = { id: 'abc', text: 'Bonjour à tous.' };

describe('calendar arithmetic', () => {
  it('adds days across month, year and leap-day boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29'); // leap year
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('is unaffected by daylight-saving changes (pure calendar dates)', () => {
    // EU and US DST transitions in 2026
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-07', 7)).toBe('2026-03-14');
    expect(addDays('2026-10-24', 7)).toBe('2026-10-31');
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
  });
  it('validates dates', () => {
    expect(isLocalDate('2026-02-29')).toBe(false);
    expect(isLocalDate('2028-02-29')).toBe(true);
    expect(isLocalDate('2026-13-01')).toBe(false);
    expect(isLocalDate('26-1-1')).toBe(false);
    expect(() => addDays('nope', 1)).toThrow();
  });
});

describe('scheduling', () => {
  it('new items: needs/getting → tomorrow, comfortable → in 3 days', () => {
    expect(newReviewItem('d', seg, 'fr-FR', 'needs', '2026-12-06').due).toBe('2026-12-07');
    expect(newReviewItem('d', seg, 'fr-FR', 'getting', '2026-12-06').due).toBe('2026-12-07');
    expect(newReviewItem('d', seg, 'fr-FR', 'comfortable', '2026-12-06').due).toBe('2026-12-09');
  });

  it('climbs the ladder 1 → 3 → 7 → 14 → 30 days and stays at 30', () => {
    let it = newReviewItem('d', seg, 'fr-FR', 'needs', '2026-01-01');
    const gaps: number[] = [];
    let day = '2026-01-01';
    for (let i = 0; i < 6; i++) {
      day = it.due;
      it = rate(it, 'comfortable', day);
      gaps.push(daysBetween(day, it.due));
    }
    expect(gaps).toEqual([3, 7, 14, 30, 30, 30]);
    expect(REVIEW_INTERVALS).toEqual([1, 3, 7, 14, 30]);
  });

  it('"needs practice" resets to tomorrow; "getting comfortable" repeats the interval', () => {
    let it = newReviewItem('d', seg, 'fr-FR', 'comfortable', '2026-01-01'); // step 1 (3 days)
    it = rate(it, 'comfortable', it.due); // step 2 (7 days)
    const g = rate(it, 'getting', it.due);
    expect(daysBetween(it.due, g.due)).toBe(7);
    const n = rate(it, 'needs', it.due);
    expect(daysBetween(it.due, n.due)).toBe(1);
    expect(n.step).toBe(0);
  });

  it('rating twice on the same day replaces the first rating (no double advance)', () => {
    const it = newReviewItem('d', seg, 'fr-FR', 'needs', '2026-01-01');
    const a = rate(it, 'comfortable', '2026-01-02');
    const b = rate(a, 'comfortable', '2026-01-02');
    expect(b.due).toBe(a.due);
    expect(b.reviews).toBe(a.reviews);
    const c = rate(b, 'needs', '2026-01-02');
    expect(c.due).toBe('2026-01-03');
    const d = rate(c, 'comfortable', '2026-01-02');
    expect(d.due).toBe(a.due);
  });

  it('missed reviews stay due and the next interval counts from the actual review day', () => {
    const it = newReviewItem('d', seg, 'fr-FR', 'needs', '2026-01-01'); // due 01-02
    expect(isDue(it, '2026-03-01')).toBe(true);
    expect(overdueDays(it, '2026-03-01')).toBe(58);
    const r = rate(it, 'comfortable', '2026-03-01');
    expect(r.due).toBe('2026-03-04');
  });

  it('a system clock moved backwards does not break scheduling', () => {
    const it = rate(newReviewItem('d', seg, 'fr-FR', 'needs', '2026-05-10'), 'comfortable', '2026-05-11');
    const back = rate(it, 'comfortable', '2026-05-01'); // earlier than lastReviewed
    expect(back.lastReviewed).toBe('2026-05-01');
    expect(isLocalDate(back.due)).toBe(true);
    expect(back.due > '2026-05-01').toBe(true);
  });

  it('manual reschedule and validation', () => {
    const it = newReviewItem('d', seg, 'fr-FR', 'needs', '2026-01-01');
    expect(reschedule(it, '2026-01-01').due).toBe('2026-01-01');
    expect(() => reschedule(it, '2026-02-30')).toThrow();
    expect(() => rate(it, 'needs', 'yesterday')).toThrow();
  });

  it('sorts due items first and builds practice segments, keeping audio clips', () => {
    const a = { ...newReviewItem('d', { id: 'a', text: 'A' }, 'en-US', 'needs', '2026-01-01'), due: '2026-01-05' };
    const b = { ...newReviewItem('d', { id: 'b', text: 'B', clip: { start: 1, end: 2 } }, 'en-US', 'needs', '2026-01-01'), due: '2026-01-02' };
    const c = { ...newReviewItem('d', { id: 'c', text: 'C' }, 'en-US', 'needs', '2026-01-01'), due: '2026-02-01' };
    const sorted = sortForReview([c, a, b], '2026-01-10');
    expect(sorted.map((x) => x.segId)).toEqual(['b', 'a', 'c']);
    expect(reviewSegments(sorted)[0]).toMatchObject({ id: 'b', text: 'B', clip: { start: 1, end: 2 } });
  });
});
