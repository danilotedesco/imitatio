import { describe, expect, it } from 'vitest';
import { mergeWithNext, normaliseClips, splitAt } from '../../src/core/clips';

describe('audio clips', () => {
  it('first split turns the whole recording into two clips', () => {
    expect(splitAt([], 4, 10)).toEqual([{ start: 0, end: 4, text: undefined }, { start: 4, end: 10 }]);
  });
  it('splits only inside a clip and not too close to an edge', () => {
    const c = splitAt([], 4, 10);
    expect(splitAt(c, 7, 10).map((x) => [x.start, x.end])).toEqual([[0, 4], [4, 7], [7, 10]]);
    expect(splitAt(c, 4.1, 10).map((x) => [x.start, x.end])).toEqual([[0, 4], [4, 10]]);
    expect(splitAt([{ start: 2, end: 3 }], 5, 10)).toEqual([{ start: 2, end: 3 }]);
  });
  it('normalises: sorts, clamps, drops tiny and invalid clips, resolves overlaps', () => {
    expect(normaliseClips([{ start: 5, end: 20 }, { start: -1, end: 3 }, { start: 2, end: 6 }, { start: 1, end: 1.1 }, { start: NaN, end: 2 }], 10)).toEqual([
      { start: 0, end: 3 },
      { start: 3, end: 6 },
      { start: 6, end: 10 },
    ]);
  });
  it('merges neighbours and keeps their labels', () => {
    expect(mergeWithNext([{ start: 0, end: 2, text: 'Hello' }, { start: 2, end: 4, text: 'world' }], 0)).toEqual([{ start: 0, end: 4, text: 'Hello world' }]);
    const one = [{ start: 0, end: 2 }];
    expect(mergeWithNext(one, 0)).toBe(one);
  });
});

import { clipSegments, fmtTime } from '../../src/core/clips';
describe('clip segments', () => {
  it('builds practice segments with stable ids, labels and intervals', () => {
    const a = clipSegments({ clips: [{ start: 0, end: 2.5, text: ' Hola ' }, { start: 2.5, end: 61.25 }, { start: 5, end: 5 }] });
    expect(a.map((s) => s.text)).toEqual(['Hola', 'Segment 2 (0:02.5–1:01.3)']);
    expect(a[1].clip).toEqual({ start: 2.5, end: 61.25 });
    expect(clipSegments({ clips: [{ start: 0, end: 2.5 }] })[0].id).toBe(a[0].id);
    expect(fmtTime(NaN)).toBe('0:00.0');
  });
});
