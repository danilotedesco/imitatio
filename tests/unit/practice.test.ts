import { describe, expect, it } from 'vitest';
import { PracticeEngine, planSegment, type EngineState } from '../../src/core/practice';
import type { PracticeSettings, Segment } from '../../src/core/types';
import { FakeClock, FakeRecorder, FakeSpeaker } from './fakes';

const base: PracticeSettings = {
  mode: 'repeat',
  level: 'sentence',
  rate: 1,
  repetitions: 1,
  wait: { mode: 'proportional', fixedSeconds: 3, multiplier: 1.5, prepSeconds: 0, minSeconds: 0, maxSeconds: 60 },
  gapSeconds: 0,
  shadowGapSeconds: 0,
  leadInSeconds: 0,
  autoAdvance: true,
  cues: false,
  record: false,
  speakPrompt: false,
  hideText: false,
};

// 10 ms per character with FakeSpeaker → "a".repeat(100) plays for 1000 ms.
const segs: Segment[] = [
  { id: 's1', text: 'a'.repeat(100), section: 0, paragraph: 0 },
  { id: 's2', text: 'b'.repeat(200), section: 0, paragraph: 0 },
  { id: 's3', text: 'c'.repeat(50), section: 0, paragraph: 1, prompt: 'prompt three' },
];

function setup(settings: Partial<PracticeSettings> = {}, recorder?: FakeRecorder) {
  const clock = new FakeClock();
  const speaker = new FakeSpeaker(clock);
  const phases: { phase: string; index: number; rep: number; t: number; dur: number | null }[] = [];
  const completed: string[] = [];
  const recorded: string[] = [];
  let cues = 0;
  let last: EngineState | null = null;
  const engine = new PracticeEngine(
    segs,
    { ...base, ...settings },
    { speaker, clock, recorder: recorder ?? null, lang: 'en-GB', promptLang: 'pt-BR' },
    {
      state: (s) => {
        if (!last || last.phase !== s.phase || last.index !== s.index || last.rep !== s.rep) {
          phases.push({ phase: s.phase, index: s.index, rep: s.rep, t: clock.t, dur: s.phaseDurationMs });
        }
        last = s;
      },
      segmentComplete: (seg) => completed.push(seg.id),
      recorded: (seg) => recorded.push(seg.id),
      cue: () => cues++,
    },
  );
  return { clock, speaker, engine, phases, completed, recorded, cues: () => cues };
}

describe('planSegment', () => {
  it('listen mode plays once with no practice window', () => {
    expect(planSegment(segs[0], { ...base, mode: 'listen', repetitions: 3 }, false).map((s) => s.kind)).toEqual(['play']);
  });
  it('repeat mode alternates play and wait for each repetition', () => {
    expect(planSegment(segs[0], { ...base, repetitions: 2, gapSeconds: 1 }, false).map((s) => s.kind)).toEqual(['play', 'wait', 'play', 'wait', 'gap']);
  });
  it('manual progression adds an await-next step except on the last segment', () => {
    expect(planSegment(segs[0], { ...base, autoAdvance: false }, false).map((s) => s.kind)).toEqual(['play', 'wait', 'await-next']);
    expect(planSegment(segs[0], { ...base, autoAdvance: false }, true).map((s) => s.kind)).toEqual(['play', 'wait']);
  });
  it('shadow mode uses lead-in and gaps between repetitions', () => {
    const plan = planSegment(segs[0], { ...base, mode: 'shadow', repetitions: 2, leadInSeconds: 2, shadowGapSeconds: 1 }, true);
    expect(plan.map((s) => s.kind)).toEqual(['leadin', 'play', 'gap', 'leadin', 'play']);
    expect(plan[0].ms).toBe(2000);
  });
  it('speaks the prompt first only when enabled and present', () => {
    expect(planSegment(segs[2], { ...base, speakPrompt: true }, true)[0].kind).toBe('prompt');
    expect(planSegment(segs[0], { ...base, speakPrompt: true }, true)[0].kind).toBe('play');
  });
});

describe('PracticeEngine timing', () => {
  it('waits for measured audio duration × multiplier, then advances', async () => {
    const { clock, engine, phases, completed } = setup();
    engine.play();
    await clock.advance(1000); // segment 1 plays 1000 ms
    const wait1 = phases.find((p) => p.phase === 'wait' && p.index === 0)!;
    expect(wait1.t).toBe(1000);
    expect(wait1.dur).toBe(1500); // 1000 × 1.5
    await clock.advance(1500);
    const play2 = phases.find((p) => p.phase === 'play' && p.index === 1)!;
    expect(play2.t).toBe(2500);
    await clock.advance(2000); // segment 2 plays 2000 ms
    const wait2 = phases.find((p) => p.phase === 'wait' && p.index === 1)!;
    expect(wait2.dur).toBe(3000); // proportional to the longer audio
    await clock.advance(3000 + 500 + 750 + 50);
    expect(engine.state.status).toBe('finished');
    expect(completed).toEqual(['s1', 's2', 's3']);
  });

  it('clamps proportional waits to min/max', async () => {
    const { clock, engine, phases } = setup({ wait: { ...base.wait, minSeconds: 2, maxSeconds: 2.5 } });
    engine.play();
    await clock.advance(1000);
    expect(phases.find((p) => p.phase === 'wait')!.dur).toBe(2000);
    await clock.advance(2000 + 2000);
    expect(phases.filter((p) => p.phase === 'wait')[1].dur).toBe(2500);
  });

  it('fixed wait ignores audio length', async () => {
    const { clock, engine, phases } = setup({ wait: { ...base.wait, mode: 'fixed', fixedSeconds: 4 } });
    engine.play();
    await clock.advance(1000);
    expect(phases.find((p) => p.phase === 'wait')!.dur).toBe(4000);
  });

  it('manual wait holds until continue()', async () => {
    const { clock, engine } = setup({ wait: { ...base.wait, mode: 'manual' } });
    engine.play();
    await clock.advance(5000);
    expect(engine.state.phase).toBe('wait');
    expect(engine.state.index).toBe(0);
    engine.continue();
    await clock.advance(10);
    expect(engine.state.index).toBe(1);
    expect(engine.state.phase).toBe('play');
  });

  it('repeats each segment the configured number of times', async () => {
    const { clock, engine, speaker } = setup({ repetitions: 3, wait: { ...base.wait, mode: 'fixed', fixedSeconds: 1 } });
    engine.play();
    await clock.advance(3 * (1000 + 1000) + 5);
    expect(speaker.spoken.filter((s) => s.text === segs[0].text)).toHaveLength(3);
    expect(engine.state.index).toBe(1);
  });

  it('manual progression waits between segments', async () => {
    const { clock, engine } = setup({ autoAdvance: false, wait: { ...base.wait, mode: 'fixed', fixedSeconds: 1 } });
    engine.play();
    await clock.advance(2100);
    expect(engine.state.phase).toBe('await-next');
    expect(engine.state.index).toBe(0);
    engine.continue();
    await clock.advance(10);
    expect(engine.state.index).toBe(1);
  });

  it('continue() skips a running countdown', async () => {
    const { clock, engine } = setup({ wait: { ...base.wait, mode: 'fixed', fixedSeconds: 30 } });
    engine.play();
    await clock.advance(1100);
    expect(engine.state.phase).toBe('wait');
    engine.continue();
    await clock.advance(10);
    expect(engine.state.index).toBe(1);
  });
});

describe('PracticeEngine interruption', () => {
  it('pause during countdown keeps the remaining time', async () => {
    const { clock, engine } = setup({ wait: { ...base.wait, mode: 'fixed', fixedSeconds: 4 } });
    engine.play();
    await clock.advance(1000 + 1000); // 1 s into the 4 s wait
    engine.pause();
    expect(engine.state.status).toBe('paused');
    expect(engine.state.pausedRemainingMs).toBe(3000);
    await clock.advance(10_000); // time passes while paused: nothing happens
    expect(engine.state.index).toBe(0);
    engine.play();
    await clock.flush();
    expect(engine.state.phase).toBe('wait');
    expect(engine.state.phaseDurationMs).toBe(3000);
    await clock.advance(3000);
    expect(engine.state.index).toBe(1);
  });

  it('pause during playback restarts that playback on resume', async () => {
    const { clock, engine, speaker } = setup();
    engine.play();
    await clock.advance(500);
    engine.pause();
    expect(speaker.cancels).toBeGreaterThan(0);
    engine.play();
    await clock.flush();
    expect(speaker.spoken.filter((s) => s.text === segs[0].text)).toHaveLength(2);
    expect(engine.state.phase).toBe('play');
  });

  it('next / prev / repeat jump while running', async () => {
    const { clock, engine, speaker } = setup();
    engine.play();
    await clock.advance(200);
    engine.next();
    await clock.flush();
    expect(engine.state.index).toBe(1);
    expect(speaker.spoken.at(-1)!.text).toBe(segs[1].text);
    engine.prev();
    await clock.flush();
    expect(engine.state.index).toBe(0);
    engine.repeat();
    await clock.flush();
    expect(speaker.spoken.at(-1)!.text).toBe(segs[0].text);
    expect(engine.state.status).toBe('running');
  });

  it('navigation while paused does not start playback', async () => {
    const { clock, engine, speaker } = setup();
    engine.goTo(2);
    await clock.advance(100);
    expect(speaker.spoken).toHaveLength(0);
    expect(engine.state.index).toBe(2);
  });

  it('a speech error pauses with a readable message', async () => {
    const clock = new FakeClock();
    const engine = new PracticeEngine(segs, base, {
      clock,
      lang: 'en',
      speaker: { speak: async () => { throw new Error('No voice available'); }, cancel() {} },
    });
    engine.play();
    await clock.flush();
    expect(engine.state.status).toBe('paused');
    expect(engine.state.error).toBe('No voice available');
  });
});

describe('PracticeEngine extras', () => {
  it('speaks the prompt in the prompt language before the target', async () => {
    const { clock, engine, speaker } = setup({ speakPrompt: true });
    engine.goTo(2);
    engine.play();
    await clock.advance(5000);
    const i = speaker.spoken.findIndex((s) => s.text === 'prompt three');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(speaker.spoken[i].lang).toBe('pt-BR');
    expect(speaker.spoken[i + 1].text).toBe(segs[2].text);
    expect(speaker.spoken[i + 1].lang).toBe('en-GB');
  });

  it('records during the practice window when enabled', async () => {
    const rec = new FakeRecorder();
    const { clock, engine, recorded } = setup({ record: true, wait: { ...base.wait, mode: 'fixed', fixedSeconds: 1 } }, rec);
    engine.play();
    await clock.advance(2100);
    expect(rec.starts).toBe(1);
    expect(rec.stops).toBe(1);
    expect(recorded).toEqual(['s1']);
  });

  it('emits a cue when it is the learner\'s turn', async () => {
    const { clock, engine, cues } = setup({ cues: true });
    engine.play();
    await clock.advance(1100);
    expect(cues()).toBe(1);
  });

  it('applies speech rate to playback', async () => {
    const { clock, engine, speaker, phases } = setup({ rate: 0.5 });
    engine.play();
    await clock.advance(2000);
    expect(speaker.spoken[0].rate).toBe(0.5);
    expect(phases.find((p) => p.phase === 'wait')!.dur).toBe(3000); // 2000 ms audio × 1.5
  });
});
