import { describe, expect, it } from 'vitest';
import { PracticeEngine, type EngineState, type Speaker } from '../../src/core/practice';
import { computeWaitMs, manualTurnCreditMs } from '../../src/core/timing';
import type { PracticeSettings, Segment } from '../../src/core/types';
import { FakeClock, FakeRecorder, FakeSpeaker } from './fakes';

/**
 * State-machine, race-condition and timing tests for the practice engine.
 * All use a deterministic fake clock and fake speaker (mocks, not real speech).
 */
const base: PracticeSettings = {
  mode: 'repeat',
  level: 'sentence',
  rate: 1,
  repetitions: 1,
  wait: { mode: 'fixed', fixedSeconds: 4, multiplier: 1.5, prepSeconds: 0, minSeconds: 0, maxSeconds: 60 },
  gapSeconds: 0,
  shadowGapSeconds: 0,
  leadInSeconds: 0,
  autoAdvance: true,
  cues: false,
  record: false,
  speakPrompt: false,
  hideText: false,
};
// 10 ms per character → s1 plays 1000 ms, s2 2000 ms, s3 500 ms.
const segs: Segment[] = [
  { id: 's1', text: 'a'.repeat(100), section: 0, paragraph: 0 },
  { id: 's2', text: 'b'.repeat(200), section: 0, paragraph: 0 },
  { id: 's3', text: 'c'.repeat(50), section: 0, paragraph: 1 },
];

function setup(settings: Partial<PracticeSettings> = {}, opts: { recorder?: FakeRecorder; segments?: Segment[]; speaker?: (c: FakeClock) => Speaker } = {}) {
  const clock = new FakeClock();
  const speaker = new FakeSpeaker(clock);
  const statuses: string[] = [];
  const spokeMs: number[] = [];
  const played: string[] = [];
  const completed: string[] = [];
  let last: EngineState | null = null;
  const engine = new PracticeEngine(
    opts.segments ?? segs,
    { ...base, ...settings },
    { speaker: opts.speaker ? opts.speaker(clock) : speaker, clock, recorder: opts.recorder ?? null, lang: 'en-US' },
    {
      state: (s) => {
        if (!last || last.status !== s.status) statuses.push(s.status);
        last = s;
      },
      spoke: (ms) => spokeMs.push(ms),
      played: (seg) => played.push(seg.id),
      segmentComplete: (seg) => completed.push(seg.id),
    },
  );
  return { clock, speaker, engine, statuses, spokeMs, played, completed };
}

describe('computeWaitMs: adaptive formula with preparation time', () => {
  const w = { mode: 'proportional' as const, fixedSeconds: 3, multiplier: 1.5, prepSeconds: 0.5, minSeconds: 1.5, maxSeconds: 20 };
  it('adds preparation time to audio × multiplier', () => {
    expect(computeWaitMs(2000, w)).toBe(3500); // 2000 × 1.5 + 500
  });
  it('clamps to the minimum and maximum, including the preparation time', () => {
    expect(computeWaitMs(200, w)).toBe(1500); // 800 < 1500
    expect(computeWaitMs(60_000, w)).toBe(20_000);
  });
  it('treats invalid inputs safely', () => {
    expect(computeWaitMs(NaN, w)).toBe(1500);
    expect(computeWaitMs(-500, w)).toBe(1500);
    expect(computeWaitMs(1000, { ...w, multiplier: -2 })).toBe(1500);
    expect(computeWaitMs(1000, { ...w, minSeconds: 10, maxSeconds: 5 })).toBe(10_000); // max below min → min wins
    expect(computeWaitMs(1000, { ...w, mode: 'fixed', fixedSeconds: -3 })).toBe(0);
    expect(computeWaitMs(1000, { ...w, prepSeconds: undefined as unknown as number })).toBe(1500);
  });
  it('caps the credit of open-ended manual turns', () => {
    expect(manualTurnCreditMs(4000, 1000, w)).toBe(4000);
    expect(manualTurnCreditMs(3_600_000, 1000, w)).toBe(20_000); // an hour away counts as at most maxSeconds
    expect(manualTurnCreditMs(3_600_000, 30_000, w)).toBe(60_000); // or 2 × audio for very long segments
  });
});

describe('state transitions', () => {
  it('idle → running → paused → running → finished', async () => {
    const { clock, engine, statuses } = setup({ wait: { ...base.wait, fixedSeconds: 1 } });
    expect(engine.state.status).toBe('idle');
    engine.play();
    await clock.advance(500);
    engine.pause();
    engine.play();
    await clock.advance(20_000);
    expect(statuses).toEqual(['running', 'paused', 'running', 'finished']);
    expect(engine.state.phase).toBe('finished');
  });

  it('stop() returns to idle from any state and nothing runs afterwards', async () => {
    const { clock, engine, speaker } = setup();
    engine.play();
    await clock.advance(1500);
    engine.stop();
    const n = speaker.spoken.length;
    await clock.advance(10_000);
    expect(engine.state.status).toBe('idle');
    expect(speaker.spoken.length).toBe(n);
  });

  it('play() after finished starts again from the first segment', async () => {
    const { clock, engine, speaker } = setup({ mode: 'listen' });
    engine.play();
    await clock.advance(5000);
    expect(engine.state.status).toBe('finished');
    engine.play();
    await clock.flush();
    expect(engine.state.index).toBe(0);
    expect(speaker.spoken.at(-1)!.text).toBe(segs[0].text);
  });

  it('a speech error moves to paused with a message; play retries', async () => {
    let fail = true;
    const { clock, engine } = setup({}, {
      speaker: (c) => ({
        async speak(_t, _o, signal) {
          if (fail) throw new Error('Speech failed (synthesis-failed).');
          await c.sleep(100, signal);
          return { durationMs: 100 };
        },
        cancel() {},
      }),
    });
    engine.play();
    await clock.flush();
    expect(engine.state).toMatchObject({ status: 'paused', error: 'Speech failed (synthesis-failed).' });
    fail = false;
    engine.play();
    await clock.advance(200);
    expect(engine.state.error).toBeNull();
    expect(engine.state.phase).toBe('wait');
  });

  it('a speaker that never finishes can still be paused and navigated', async () => {
    const { clock, engine } = setup({}, {
      speaker: () => ({
        speak: (_t, _o, signal) => new Promise((_r, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('x'), { name: 'AbortError' })))),
        cancel() {},
      }),
    });
    engine.play();
    await clock.advance(60_000);
    expect(engine.state.phase).toBe('play');
    engine.next();
    await clock.flush();
    expect(engine.state.index).toBe(1);
    engine.pause();
    expect(engine.state.status).toBe('paused');
  });
});

describe('races and rapid interaction', () => {
  it('pressing play repeatedly starts only one playback', async () => {
    const { clock, engine, speaker } = setup();
    engine.play();
    engine.play();
    engine.play();
    await clock.advance(10);
    expect(speaker.spoken).toHaveLength(1);
  });

  it('rapid toggle does not leave two loops running', async () => {
    const { clock, engine, speaker } = setup({ wait: { ...base.wait, fixedSeconds: 1 } });
    for (let i = 0; i < 7; i++) engine.toggle(); // ends running
    await clock.advance(1000 + 1000 + 10);
    // Exactly one live loop: s1 played (possibly restarted), then s2 started once.
    expect(engine.state.index).toBe(1);
    expect(speaker.spoken.filter((s) => s.text === segs[1].text)).toHaveLength(1);
  });

  it('rapid next() presses land on the right segment without duplicate playback', async () => {
    const { clock, engine, speaker } = setup();
    engine.play();
    engine.next();
    engine.next();
    engine.next(); // already at the last: no-op
    await clock.flush();
    expect(engine.state.index).toBe(2);
    expect(speaker.spoken.map((s) => s.text)).toEqual([segs[0].text, segs[1].text, segs[2].text]);
    await clock.advance(500 + 4000 + 10);
    expect(engine.state.status).toBe('finished');
  });

  it('a stale timer from an aborted run cannot advance the new run', async () => {
    const { clock, engine } = setup({ wait: { ...base.wait, fixedSeconds: 2 } });
    engine.play();
    await clock.advance(1500); // in the wait, 0.5 s elapsed
    engine.repeat(); // restart s1
    await clock.advance(1600); // the old wait would have ended at t=3000
    expect(engine.state.index).toBe(0);
    expect(engine.state.phase).toBe('wait');
  });

  it('double continue() does not skip two steps', async () => {
    const { clock, engine } = setup({ wait: { ...base.wait, fixedSeconds: 30 }, autoAdvance: false });
    engine.play();
    await clock.advance(1100);
    engine.continue();
    engine.continue();
    await clock.flush();
    expect(engine.state.phase).toBe('await-next');
    expect(engine.state.index).toBe(0);
  });

  it('segmentComplete fires once per completed segment', async () => {
    const { clock, engine, completed } = setup({ wait: { ...base.wait, fixedSeconds: 1 } });
    engine.play();
    await clock.advance(1500);
    engine.pause();
    engine.play();
    await clock.advance(20_000);
    expect(completed).toEqual(['s1', 's2', 's3']);
  });
});

describe('countdown control', () => {
  it('extend() adds time to the running countdown', async () => {
    const { clock, engine } = setup();
    engine.play();
    await clock.advance(1000 + 3000); // 3 s into the 4 s wait
    engine.extend(5000);
    expect(engine.state.phaseDurationMs).toBe(9000);
    await clock.advance(1500); // the original deadline passes
    expect(engine.state.index).toBe(0);
    await clock.advance(4600);
    expect(engine.state.index).toBe(1);
  });

  it('extend() while paused adds to the remaining time', async () => {
    const { clock, engine } = setup();
    engine.play();
    await clock.advance(2000); // 1 s into the wait
    engine.pause();
    engine.extend(2000);
    expect(engine.state.pausedRemainingMs).toBe(5000);
    engine.play();
    await clock.advance(4900);
    expect(engine.state.index).toBe(0);
    await clock.advance(200);
    expect(engine.state.index).toBe(1);
  });

  it('extend() outside a countdown is ignored', () => {
    const { engine } = setup();
    engine.extend(5000);
    expect(engine.state.phaseDurationMs).toBeNull();
  });

  it('continue() while paused in a countdown skips it and resumes', async () => {
    const { clock, engine, speaker } = setup();
    engine.play();
    await clock.advance(1500);
    engine.pause();
    engine.continue();
    await clock.flush();
    expect(engine.state.status).toBe('running');
    expect(engine.state.index).toBe(1);
    expect(speaker.spoken.at(-1)!.text).toBe(segs[1].text);
  });

  it('continue() while paused in a manual turn moves on', async () => {
    const { clock, engine } = setup({ wait: { ...base.wait, mode: 'manual' } });
    engine.play();
    await clock.advance(3000);
    engine.pause();
    expect(engine.state.phase).toBe('wait');
    engine.continue();
    await clock.flush();
    expect(engine.state.index).toBe(1);
  });

  it('continue() while paused during playback does nothing', async () => {
    const { clock, engine } = setup();
    engine.play();
    await clock.advance(300);
    engine.pause();
    engine.continue();
    await clock.flush();
    expect(engine.state.status).toBe('paused');
    expect(engine.state.index).toBe(0);
  });
});

describe('settings changes', () => {
  it('while running: the current segment restarts with the new settings', async () => {
    const { clock, engine, speaker } = setup();
    engine.play();
    await clock.advance(500);
    engine.updateSettings({ ...base, rate: 0.5 });
    await clock.flush();
    expect(speaker.spoken.at(-1)).toMatchObject({ text: segs[0].text, rate: 0.5 });
    expect(engine.state.status).toBe('running');
  });

  it('while paused: the step position is reset, so a shorter plan cannot be skipped over', async () => {
    const { clock, engine, speaker, completed } = setup({ repetitions: 3, wait: { ...base.wait, fixedSeconds: 1 } });
    engine.play();
    await clock.advance(1000 + 1000 + 1000 + 500); // inside the 2nd wait (step 3 of 6)
    engine.pause();
    engine.updateSettings({ ...base, repetitions: 1, wait: { ...base.wait, fixedSeconds: 1 } });
    expect(engine.state.pausedRemainingMs).toBeNull();
    engine.play();
    await clock.flush();
    // s1 plays again from its first step instead of being silently marked complete.
    expect(engine.state.index).toBe(0);
    expect(engine.state.phase).toBe('play');
    expect(completed).toEqual([]);
    expect(speaker.spoken.filter((s) => s.text === segs[0].text)).toHaveLength(3);
  });

  it('changing the mode while running switches the plan', async () => {
    const { clock, engine } = setup();
    engine.play();
    await clock.advance(200);
    engine.updateSettings({ ...base, mode: 'listen' });
    await clock.advance(1100);
    expect(engine.state.index).toBe(1); // no wait in listen mode
  });

  it('setSegments (e.g. changing the unit or document) halts and resets', async () => {
    const { clock, engine } = setup();
    engine.play();
    await clock.advance(1500);
    engine.setSegments(segs.slice(0, 1), 5);
    expect(engine.state).toMatchObject({ status: 'idle', index: 0, phase: 'idle' });
    await clock.advance(10_000);
    expect(engine.state.status).toBe('idle');
  });

  it('an empty document never starts', () => {
    const { engine } = setup({}, { segments: [] });
    engine.play();
    engine.next();
    engine.goTo(3);
    expect(engine.state.status).toBe('idle');
  });
});

describe('statistics events', () => {
  it('reports plays, and speaking opportunity for turns and shadowing', async () => {
    const { clock, engine, played, spokeMs } = setup({ repetitions: 2, wait: { ...base.wait, fixedSeconds: 1 } });
    engine.play();
    await clock.advance(2 * (1000 + 1000) + 5);
    expect(played).toEqual(['s1', 's1']);
    expect(spokeMs).toEqual([1000, 1000]);
  });

  it('shadowing counts the shadowed playback as speaking opportunity', async () => {
    const { clock, engine, spokeMs } = setup({ mode: 'shadow' });
    engine.play();
    await clock.advance(1005);
    expect(spokeMs).toEqual([1000]);
  });

  it('a manual turn left open for an hour is credited at most the cap', async () => {
    const { clock, engine, spokeMs } = setup({ wait: { ...base.wait, mode: 'manual', maxSeconds: 20 } });
    engine.play();
    await clock.advance(1000 + 3_600_000, 1000);
    engine.continue();
    await clock.flush();
    expect(spokeMs).toEqual([20_000]);
  });

  it('a countdown interrupted by pause credits only the time actually completed after resume', async () => {
    const { clock, engine, spokeMs } = setup();
    engine.play();
    await clock.advance(1000 + 2000);
    engine.pause();
    await clock.advance(60_000);
    engine.play();
    await clock.advance(2100);
    expect(spokeMs).toEqual([2000]); // the paused minute is not counted
  });
});

describe('microphone handling (mocked recorder)', () => {
  it('releases the microphone when paused, stopped, finished and destroyed', async () => {
    const rec = new FakeRecorder();
    const { clock, engine } = setup({ record: true, wait: { ...base.wait, fixedSeconds: 1 } }, { recorder: rec });
    engine.play();
    await clock.advance(1500);
    expect(rec.starts).toBe(1);
    engine.pause();
    expect(rec.cancels).toBe(1); // the unfinished take is discarded
    const afterPause = rec.releases;
    expect(afterPause).toBeGreaterThan(0);
    engine.play();
    await clock.advance(20_000);
    expect(engine.state.status).toBe('finished');
    expect(rec.releases).toBeGreaterThan(afterPause);
    const afterFinish = rec.releases;
    engine.destroy();
    expect(rec.releases).toBeGreaterThan(afterFinish);
  });

  it('records during shadowed playback, not during the get-ready countdown', async () => {
    const rec = new FakeRecorder();
    const { clock, engine } = setup({ mode: 'shadow', record: true, leadInSeconds: 2 }, { recorder: rec });
    engine.play();
    await clock.advance(1500);
    expect(engine.state.phase).toBe('leadin');
    expect(engine.state.recording).toBe(false);
    await clock.advance(1000);
    expect(engine.state.phase).toBe('play');
    expect(engine.state.recording).toBe(true);
  });

  it('a microphone failure is reported and practice continues without recording', async () => {
    const rec = new FakeRecorder();
    rec.start = async () => {
      throw new Error('Microphone permission was denied.');
    };
    const { clock, engine } = setup({ record: true, wait: { ...base.wait, fixedSeconds: 1 } }, { recorder: rec });
    engine.play();
    await clock.advance(1100);
    expect(engine.state.error).toMatch(/Recording unavailable: Microphone permission was denied/);
    expect(engine.state.status).toBe('running');
    await clock.advance(1000);
    expect(engine.state.index).toBe(1);
  });
});

describe('microphone opening race (mocked recorder)', () => {
  it('pausing while the microphone is still opening does not leave it recording', async () => {
    const rec = new FakeRecorder();
    let open!: () => void;
    rec.start = () => {
      rec.starts++;
      return new Promise<void>((r) => (open = r)); // permission prompt / device still pending
    };
    const { clock, engine } = setup({ record: true, wait: { ...base.wait, fixedSeconds: 1 } }, { recorder: rec });
    engine.play();
    await clock.advance(1050); // s1 played, the turn is waiting for the microphone
    expect(rec.starts).toBe(1);
    engine.pause();
    const releasesAtPause = rec.releases;
    const cancelsAtPause = rec.cancels;
    open(); // the microphone opens after the pause
    await clock.flush();
    expect(engine.state.status).toBe('paused');
    expect(engine.state.recording).toBe(false);
    expect(engine.state.error).toBeNull();
    expect(rec.cancels).toBeGreaterThan(cancelsAtPause);
    expect(rec.releases).toBeGreaterThan(releasesAtPause);
  });

  it('a recorder aborted by a pause is not reported as a microphone error', async () => {
    const rec = new FakeRecorder();
    let fail!: () => void;
    rec.start = () => new Promise<void>((_, rej) => (fail = () => { const e = new Error('Aborted'); e.name = 'AbortError'; rej(e); }));
    const { clock, engine } = setup({ record: true, wait: { ...base.wait, fixedSeconds: 1 } }, { recorder: rec });
    engine.play();
    await clock.advance(1050);
    engine.pause();
    fail();
    await clock.flush();
    expect(engine.state.error).toBeNull();
    expect(engine.state.status).toBe('paused');
  });
});

describe('audio clips (imported human recordings)', () => {
  it('passes the clip to the speaker and times the turn from the clip length', async () => {
    const clipSegs: Segment[] = [{ id: 'c1', text: '', section: 0, paragraph: 0, clip: { start: 2, end: 4.5 } }];
    const { clock, engine, speaker } = setup({ wait: { ...base.wait, mode: 'proportional', multiplier: 1 } }, { segments: clipSegs });
    engine.play();
    await clock.advance(2510);
    expect(speaker.spoken[0].clip).toEqual({ start: 2, end: 4.5 });
    expect(engine.state.phaseDurationMs).toBe(2500);
  });
});
