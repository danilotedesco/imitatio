import { describe, expect, it } from 'vitest';
import { SessionTracker } from '../../src/core/session';
import type { PracticeSettings } from '../../src/core/types';
import { DEFAULT_PRACTICE } from '../../src/settings';

const meta = { id: 's1', docId: 'd1', startedAt: 1_700_000_000_000, date: '2026-12-06', appVersion: 'test' };

describe('SessionTracker', () => {
  it('counts only running time as active time', () => {
    let t = 0;
    const tr = new SessionTracker(meta, () => t);
    tr.status('running', DEFAULT_PRACTICE);
    t = 10_000;
    tr.status('paused', DEFAULT_PRACTICE);
    t = 600_000; // ten minutes paused
    tr.status('running', DEFAULT_PRACTICE);
    t = 615_000;
    tr.status('finished', DEFAULT_PRACTICE);
    tr.played();
    const rec = tr.finish(Date.now())!;
    expect(rec.activeMs).toBe(25_000);
  });

  it('repeated status events do not double count', () => {
    let t = 0;
    const tr = new SessionTracker(meta, () => t);
    tr.status('running', DEFAULT_PRACTICE);
    t = 5000;
    tr.status('running', DEFAULT_PRACTICE);
    t = 8000;
    tr.status('paused', DEFAULT_PRACTICE);
    tr.status('paused', DEFAULT_PRACTICE);
    expect(tr.finish(0)!.activeMs).toBe(8000);
  });

  it('does not record abandoned sessions (opened but not practised)', () => {
    let t = 0;
    const tr = new SessionTracker(meta, () => t);
    expect(tr.finish(0)).toBeNull();
    const tr2 = new SessionTracker(meta, () => t);
    tr2.status('running', DEFAULT_PRACTICE);
    t = 1000;
    tr2.status('paused', DEFAULT_PRACTICE);
    expect(tr2.finish(0)).toBeNull();
  });

  it('records the modes used and the settings in force', () => {
    let t = 0;
    const tr = new SessionTracker(meta, () => t);
    const shadow: PracticeSettings = { ...DEFAULT_PRACTICE, mode: 'shadow', rate: 0.8 };
    tr.status('running', DEFAULT_PRACTICE);
    tr.status('running', shadow);
    t = 5000;
    tr.listened(1200);
    tr.spoke(900);
    tr.recorded(800);
    tr.segmentCompleted();
    const r = tr.finish(1)!;
    expect(r.modes).toEqual(['repeat', 'shadow']);
    expect(r.settings.rate).toBe(0.8);
    expect(r).toMatchObject({ listenMs: 1200, speakOpportunityMs: 900, recordedMs: 800, segmentsCompleted: 1, appVersion: 'test' });
  });

  it('ignores negative durations', () => {
    const tr = new SessionTracker(meta, () => 0);
    tr.listened(-5);
    tr.spoke(-5);
    tr.recorded(-5);
    tr.status('running', DEFAULT_PRACTICE);
    tr.played();
    expect(tr.finish(0)).toMatchObject({ listenMs: 0, speakOpportunityMs: 0, recordedMs: 0 });
  });
});
