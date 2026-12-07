import { describe, expect, it } from 'vitest';
import { buildResearchExport, csvField, SESSION_COLUMNS, sessionsCsv } from '../../src/core/researchExport';
import { newReviewItem } from '../../src/core/review';
import type { SessionRecord } from '../../src/core/types';

const session: SessionRecord = {
  id: 'sess-1', docId: 'doc-1', startedAt: Date.UTC(2026, 11, 6, 10), endedAt: Date.UTC(2026, 11, 6, 10, 20), date: '2026-12-06',
  modes: ['repeat', 'shadow'], activeMs: 600_000, listenMs: 200_000, speakOpportunityMs: 250_000, recordedMs: 0, plays: 40, segmentsCompleted: 20, reviewsRated: 2,
  settings: { rate: 0.9, level: 'sentence', repetitions: 1, waitMode: 'proportional', multiplier: 1.5, prepSeconds: 0.5, minSeconds: 1.5, maxSeconds: 20, fixedSeconds: 3, record: false, hideText: false },
  appVersion: '0.2.0', selfReport: { confidence: 4, at: 1 },
};

describe('research export', () => {
  it('CSV has a header matching the data dictionary and one row per session', () => {
    const csv = sessionsCsv([session], new Map([['doc-1', 'fr-FR']]));
    const [head, row] = csv.trim().split('\r\n');
    expect(head.split(',')).toEqual([...SESSION_COLUMNS]);
    const cells = row.split(',');
    expect(cells[SESSION_COLUMNS.indexOf('doc_lang')]).toBe('fr-FR');
    expect(cells[SESSION_COLUMNS.indexOf('active_s')]).toBe('600');
    expect(cells[SESSION_COLUMNS.indexOf('modes')]).toBe('repeat+shadow');
    expect(cells[SESSION_COLUMNS.indexOf('self_confidence')]).toBe('4');
    expect(cells[SESSION_COLUMNS.indexOf('self_comfort')]).toBe('');
  });

  it('escapes CSV fields and neutralises formula injection', () => {
    expect(csvField('a,b')).toBe('"a,b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvField(-3)).toBe('-3');
  });

  it('JSON export contains no document or segment text', () => {
    const item = newReviewItem('doc-1', { id: 'seg', text: 'SECRET SENTENCE' }, 'fr-FR', 'needs', '2026-12-06');
    const out = buildResearchExport([session], [{ date: '2026-12-06', listenMs: 1, speakMs: 2, segments: 3 }], [item], new Map(), '0.2.0');
    const json = JSON.stringify(out);
    expect(json).not.toContain('SECRET');
    expect(out.daily[0]).toEqual({ date: '2026-12-06', listenMs: 1, speakMs: 2, segments: 3, plays: 0, recordedMs: 0, reviews: 0 });
    expect(out.reviewItems[0]).toMatchObject({ segment_id: 'seg', status: 'needs', due: '2026-12-07' });
  });
});
