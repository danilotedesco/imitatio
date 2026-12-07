import { computeWaitMs, manualTurnCreditMs } from './timing';
import type { PracticeSettings, Segment } from './types';

export interface SpeakOptions {
  lang: string;
  rate: number;
  /** Play this interval of an imported recording instead of synthesising the text. */
  clip?: { start: number; end: number };
}

/** Something that can speak text (or play a clip) and report how long playback actually took. */
export interface Speaker {
  speak(text: string, opts: SpeakOptions, signal: AbortSignal): Promise<{ durationMs: number }>;
  cancel(): void;
}

export interface Clock {
  now(): number;
  /** Resolves after `ms`, rejects with AbortError when the signal aborts. */
  sleep(ms: number, signal: AbortSignal): Promise<void>;
}

export interface RecorderLike {
  start(): Promise<void>;
  /** Stops and returns the take, or null if nothing was recorded. */
  stop(): Promise<{ blob: Blob; durationMs: number } | null>;
  cancel(): void;
  /** Release the microphone (stop all tracks). Called whenever practice stops running. */
  release?(): void;
}

export type StepKind = 'leadin' | 'prompt' | 'play' | 'wait' | 'gap' | 'await-next';

export interface Step {
  kind: StepKind;
  /** 0-based repetition this step belongs to (play / wait / gap). */
  rep: number;
  /** Fixed duration for timed steps that do not depend on audio length. */
  ms?: number;
}

export type Phase = 'idle' | StepKind | 'finished';

export interface EngineState {
  status: 'idle' | 'running' | 'paused' | 'finished';
  index: number;
  phase: Phase;
  rep: number;
  repetitions: number;
  /** Timed phase bookkeeping for countdown display (clock.now() based). */
  phaseStartedAt: number;
  phaseDurationMs: number | null;
  /** Remaining time of a paused timed phase. */
  pausedRemainingMs: number | null;
  /** Measured duration of the last playback of the current segment. */
  lastAudioMs: number | null;
  recording: boolean;
  error: string | null;
}

export interface EngineEvents {
  state?: (s: EngineState) => void;
  segmentComplete?: (seg: Segment, index: number) => void;
  /** Measured model playback (ms). */
  listened?: (ms: number) => void;
  /** A model playback of the target segment finished. */
  played?: (seg: Segment) => void;
  /** Speaking opportunity (ms): a learner turn or shadowed playback. Not proof of speech. */
  spoke?: (ms: number) => void;
  recorded?: (seg: Segment, take: { blob: Blob; durationMs: number }) => void;
  cue?: () => void;
}

export interface EngineDeps {
  speaker: Speaker;
  clock: Clock;
  recorder?: RecorderLike | null;
  lang: string;
  promptLang?: string;
}

const TIMED: Phase[] = ['wait', 'gap', 'leadin'];

/** The ordered steps for one segment under the given settings. Pure; unit-tested. */
export function planSegment(seg: Segment, s: PracticeSettings, isLast: boolean): Step[] {
  const steps: Step[] = [];
  const reps = repsFor(s);
  if (s.speakPrompt && seg.prompt) steps.push({ kind: 'prompt', rep: 0 });
  for (let rep = 0; rep < reps; rep++) {
    if (s.mode === 'shadow' && s.leadInSeconds > 0) steps.push({ kind: 'leadin', rep, ms: s.leadInSeconds * 1000 });
    steps.push({ kind: 'play', rep });
    if (s.mode === 'repeat') steps.push({ kind: 'wait', rep });
    else if (s.mode === 'shadow' && rep < reps - 1 && s.shadowGapSeconds > 0) steps.push({ kind: 'gap', rep, ms: s.shadowGapSeconds * 1000 });
  }
  if (!isLast) {
    if (!s.autoAdvance) steps.push({ kind: 'await-next', rep: reps - 1 });
    else if (s.gapSeconds > 0) steps.push({ kind: 'gap', rep: reps - 1, ms: s.gapSeconds * 1000 });
  }
  return steps;
}

function repsFor(s: PracticeSettings) {
  return s.mode === 'listen' ? 1 : Math.min(20, Math.max(1, Math.round(s.repetitions) || 1));
}

function isAbort(e: unknown): boolean {
  return e instanceof DOMException ? e.name === 'AbortError' : (e as { name?: string })?.name === 'AbortError';
}

export function abortError(): Error {
  const e = new Error('Aborted');
  e.name = 'AbortError';
  return e;
}

/**
 * Practice sequencer. Executes the step plan of each segment, measures actual
 * playback duration, runs countdowns, and supports pause / resume / repeat /
 * previous / next / manual continue / extra time at any point.
 *
 * State machine (status × phase):
 *   idle ─play→ running ─pause→ paused ─play→ running … ─last step→ finished
 *   running phases: prompt → leadin → play → wait → gap → await-next (per plan)
 *
 * Guarantees:
 *   - Every asynchronous continuation checks a run id, so a stale speech or
 *     timer callback can never advance a newer run (no duplicate playback or
 *     duplicate progression).
 *   - Pausing during playback restarts that playback on resume (speech
 *     engines cannot reliably resume mid-utterance); pausing during a
 *     countdown keeps the remaining time.
 *   - The microphone is released whenever the engine stops running.
 */
export class PracticeEngine {
  private segments: Segment[];
  private settings: PracticeSettings;
  private deps: EngineDeps;
  private events: EngineEvents;
  private stepIdx = 0;
  private controller: AbortController | null = null;
  /** Ends the current timed or manual step early (continue / skip). */
  private skipCurrent: (() => void) | null = null;
  /** Wakes a running countdown so it re-reads its (extended) deadline. */
  private wakeTimer: (() => void) | null = null;
  private runId = 0;
  state: EngineState;

  constructor(segments: Segment[], settings: PracticeSettings, deps: EngineDeps, events: EngineEvents = {}, startIndex = 0) {
    this.segments = segments;
    this.settings = settings;
    this.deps = deps;
    this.events = events;
    this.state = {
      status: 'idle',
      index: Math.min(Math.max(0, startIndex), Math.max(0, segments.length - 1)),
      phase: 'idle',
      rep: 0,
      repetitions: repsFor(settings),
      phaseStartedAt: 0,
      phaseDurationMs: null,
      pausedRemainingMs: null,
      lastAudioMs: null,
      recording: false,
      error: null,
    };
  }

  get current(): Segment | undefined {
    return this.segments[this.state.index];
  }

  get length() {
    return this.segments.length;
  }

  get currentSettings() {
    return this.settings;
  }

  private set(patch: Partial<EngineState>) {
    this.state = { ...this.state, ...patch };
    this.events.state?.(this.state);
  }

  /**
   * Update settings. While running, the current segment restarts with the new
   * plan. While paused, the current segment's plan is reset so the stored
   * step position can never point into a different plan.
   */
  updateSettings(s: PracticeSettings) {
    const status = this.state.status;
    this.settings = s;
    this.set({ repetitions: repsFor(s) });
    if (status === 'running') this.restartSegment();
    else if (status === 'paused') {
      this.stepIdx = 0;
      this.set({ rep: 0, pausedRemainingMs: null, phase: 'idle', phaseDurationMs: null });
    }
  }

  play() {
    if (this.segments.length === 0) return;
    if (this.state.status === 'running') return;
    if (this.state.status === 'finished') {
      this.stepIdx = 0;
      this.set({ index: 0, pausedRemainingMs: null });
    }
    this.startLoop();
  }

  pause() {
    if (this.state.status !== 'running') return;
    const { phaseDurationMs, phaseStartedAt, phase } = this.state;
    let remaining: number | null = null;
    if (phaseDurationMs !== null && TIMED.includes(phase)) {
      remaining = Math.max(0, phaseDurationMs - (this.deps.clock.now() - phaseStartedAt));
    }
    this.halt();
    this.set({ status: 'paused', pausedRemainingMs: remaining });
  }

  toggle() {
    if (this.state.status === 'running') this.pause();
    else this.play();
  }

  stop() {
    this.halt();
    this.stepIdx = 0;
    this.set({ status: 'idle', phase: 'idle', pausedRemainingMs: null, phaseDurationMs: null });
  }

  /**
   * Manual continue: ends a manual wait, skips the current countdown, or —
   * when paused on a wait / gap / await-next — skips that step and resumes.
   */
  continue() {
    if (this.state.status === 'running') {
      this.skipCurrent?.();
      return;
    }
    if (this.state.status === 'paused' && (TIMED.includes(this.state.phase) || this.state.phase === 'await-next')) {
      this.stepIdx += 1;
      this.set({ pausedRemainingMs: null });
      this.startLoop();
    }
  }

  /** Add time to the running (or paused) countdown. */
  extend(ms: number) {
    if (!(ms > 0)) return;
    const { status, phase, phaseDurationMs, pausedRemainingMs } = this.state;
    if (!TIMED.includes(phase) || phaseDurationMs === null) return;
    if (status === 'running') {
      this.set({ phaseDurationMs: phaseDurationMs + ms });
      this.wakeTimer?.();
    } else if (status === 'paused' && pausedRemainingMs !== null) {
      this.set({ pausedRemainingMs: pausedRemainingMs + ms, phaseDurationMs: phaseDurationMs + ms });
    }
  }

  next() {
    if (this.state.index >= this.segments.length - 1) return;
    this.goTo(this.state.index + 1);
  }

  prev() {
    this.goTo(Math.max(0, this.state.index - 1));
  }

  /** Replay the current segment from its first step. */
  repeat() {
    if (this.state.status === 'running') this.restartSegment();
    else {
      this.halt();
      this.stepIdx = 0;
      this.set({ rep: 0, pausedRemainingMs: null, lastAudioMs: null, phase: 'idle', phaseDurationMs: null, status: this.state.status === 'finished' ? 'idle' : this.state.status });
      this.startLoop();
    }
  }

  goTo(index: number) {
    if (this.segments.length === 0) return;
    const i = Math.min(Math.max(0, index), this.segments.length - 1);
    const wasRunning = this.state.status === 'running';
    this.halt();
    this.stepIdx = 0;
    this.set({
      index: i,
      rep: 0,
      lastAudioMs: null,
      pausedRemainingMs: null,
      phase: 'idle',
      phaseDurationMs: null,
      status: wasRunning ? 'running' : this.state.status === 'finished' ? 'idle' : this.state.status,
    });
    if (wasRunning) this.startLoop();
  }

  setSegments(segments: Segment[], index = 0) {
    this.halt();
    this.segments = segments;
    this.stepIdx = 0;
    this.set({ index: Math.min(Math.max(0, index), Math.max(0, segments.length - 1)), status: 'idle', phase: 'idle', rep: 0, pausedRemainingMs: null, phaseDurationMs: null, lastAudioMs: null, error: null });
  }

  destroy() {
    this.halt();
    this.deps.recorder?.release?.();
    this.events = {};
  }

  private restartSegment() {
    this.halt();
    this.stepIdx = 0;
    this.set({ rep: 0, pausedRemainingMs: null, lastAudioMs: null, phase: 'idle', phaseDurationMs: null });
    this.startLoop();
  }

  private halt() {
    this.runId++;
    this.controller?.abort();
    this.controller = null;
    this.skipCurrent = null;
    this.wakeTimer = null;
    this.deps.speaker.cancel();
    if (this.state.recording) {
      this.deps.recorder?.cancel();
      this.set({ recording: false });
    }
    this.deps.recorder?.release?.();
  }

  private startLoop() {
    // Never leave an earlier run alive: one loop at a time.
    this.runId++;
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;
    const id = this.runId;
    this.set({ status: 'running', error: null });
    this.loop(controller.signal, id).catch((e) => {
      if (isAbort(e) || id !== this.runId) return;
      this.halt();
      this.set({ status: 'paused', phase: 'idle', error: e instanceof Error ? e.message : String(e) });
    });
  }

  /** A countdown that can be skipped (continue) and extended (extend). */
  private async timed(phase: StepKind, rep: number, ms: number, signal: AbortSignal, id: number) {
    const remaining = this.state.pausedRemainingMs;
    const duration = remaining !== null ? remaining : ms;
    this.set({ phase, rep, phaseStartedAt: this.deps.clock.now(), phaseDurationMs: duration, pausedRemainingMs: null });
    let skipped = false;
    let interrupt: (() => void) | null = null;
    this.skipCurrent = () => {
      skipped = true;
      interrupt?.();
    };
    this.wakeTimer = () => interrupt?.();
    try {
      while (!skipped) {
        if (signal.aborted || id !== this.runId) throw abortError();
        const left = this.state.phaseStartedAt + (this.state.phaseDurationMs ?? 0) - this.deps.clock.now();
        if (left <= 0) break;
        const inner = new AbortController();
        interrupt = () => inner.abort();
        const onOuterAbort = () => inner.abort();
        signal.addEventListener('abort', onOuterAbort, { once: true });
        try {
          await this.deps.clock.sleep(left, inner.signal);
        } catch (e) {
          if (signal.aborted || id !== this.runId) throw abortError();
          if (!isAbort(e)) throw e;
          // Interrupted by skip or extend: loop re-reads the deadline.
        } finally {
          signal.removeEventListener('abort', onOuterAbort);
          interrupt = null;
        }
      }
    } finally {
      if (id === this.runId) {
        this.skipCurrent = null;
        this.wakeTimer = null;
      }
    }
  }

  private waitManual(phase: StepKind, rep: number, signal: AbortSignal) {
    this.set({ phase, rep, phaseStartedAt: this.deps.clock.now(), phaseDurationMs: null, pausedRemainingMs: null });
    return new Promise<void>((resolve, reject) => {
      const onAbort = () => reject(abortError());
      if (signal.aborted) return onAbort();
      signal.addEventListener('abort', onAbort, { once: true });
      this.skipCurrent = () => {
        signal.removeEventListener('abort', onAbort);
        this.skipCurrent = null;
        resolve();
      };
    });
  }

  private async loop(signal: AbortSignal, id: number) {
    const alive = () => !signal.aborted && id === this.runId;
    while (this.state.index < this.segments.length) {
      const seg = this.segments[this.state.index];
      const isLast = this.state.index === this.segments.length - 1;
      const steps = planSegment(seg, this.settings, isLast);
      while (this.stepIdx < steps.length) {
        if (!alive()) throw abortError();
        const step = steps[this.stepIdx];
        await this.runStep(step, seg, signal, id);
        if (!alive()) throw abortError();
        this.stepIdx += 1;
        // Segment counts as practised once its last play (and practice window) is done.
        const remaining = steps.slice(this.stepIdx);
        if (!remaining.some((x) => x.kind === 'play' || x.kind === 'wait') && (step.kind === 'play' || step.kind === 'wait')) {
          this.events.segmentComplete?.(seg, this.state.index);
        }
      }
      if (isLast) break;
      this.stepIdx = 0;
      this.set({ index: this.state.index + 1, rep: 0, lastAudioMs: null, phase: 'idle', phaseDurationMs: null });
    }
    if (!alive()) throw abortError();
    this.stepIdx = 0;
    this.skipCurrent = null;
    this.deps.recorder?.release?.();
    this.set({ status: 'finished', phase: 'finished', phaseDurationMs: null });
  }

  private async runStep(step: Step, seg: Segment, signal: AbortSignal, id: number) {
    const st = this.settings;
    const { speaker, recorder } = this.deps;
    switch (step.kind) {
      case 'leadin':
      case 'gap':
        await this.timed(step.kind, step.rep, step.ms ?? 0, signal, id);
        return;
      case 'prompt': {
        this.set({ phase: 'prompt', rep: 0, phaseStartedAt: this.deps.clock.now(), phaseDurationMs: null });
        const r = await speaker.speak(seg.prompt ?? '', { lang: this.deps.promptLang ?? this.deps.lang, rate: st.rate }, signal);
        this.events.listened?.(r.durationMs);
        return;
      }
      case 'play': {
        const recordDuringPlay = st.mode === 'shadow' && st.record && !!recorder;
        this.set({ phase: 'play', rep: step.rep, phaseStartedAt: this.deps.clock.now(), phaseDurationMs: null, pausedRemainingMs: null });
        if (recordDuringPlay) await this.startRecording(signal, id);
        if (signal.aborted || id !== this.runId) throw abortError();
        const r = await speaker.speak(seg.text, { lang: this.deps.lang, rate: st.rate, clip: seg.clip }, signal);
        this.set({ lastAudioMs: r.durationMs });
        this.events.listened?.(r.durationMs);
        this.events.played?.(seg);
        if (st.mode === 'shadow') this.events.spoke?.(r.durationMs);
        if (recordDuringPlay) await this.finishRecording(seg);
        return;
      }
      case 'wait': {
        const audioMs = this.state.lastAudioMs ?? 0;
        const ms = computeWaitMs(audioMs, st.wait);
        const resumed = this.state.pausedRemainingMs !== null;
        if (st.cues && !resumed) this.events.cue?.();
        const rec = st.record && !!recorder;
        if (rec) await this.startRecording(signal, id);
        if (signal.aborted || id !== this.runId) throw abortError();
        const started = this.deps.clock.now();
        if (ms === null) {
          await this.waitManual('wait', step.rep, signal);
          this.events.spoke?.(manualTurnCreditMs(this.deps.clock.now() - started, audioMs, st.wait));
        } else {
          await this.timed('wait', step.rep, ms, signal, id);
          this.events.spoke?.(this.deps.clock.now() - started);
        }
        if (rec) await this.finishRecording(seg);
        return;
      }
      case 'await-next':
        await this.waitManual('await-next', step.rep, signal);
        return;
    }
  }

  private async startRecording(signal: AbortSignal, id: number) {
    try {
      await this.deps.recorder!.start();
      if (signal.aborted || id !== this.runId) {
        // Paused or stopped while the microphone was opening: do not leave it recording.
        this.deps.recorder!.cancel();
        this.deps.recorder!.release?.();
        throw abortError();
      }
      this.set({ recording: true });
    } catch (e) {
      if (isAbort(e) || signal.aborted || id !== this.runId) throw abortError();
      this.set({ recording: false, error: `Recording unavailable: ${e instanceof Error ? e.message : String(e)}` });
    }
  }

  private async finishRecording(seg: Segment) {
    if (!this.state.recording) return;
    const take = await this.deps.recorder!.stop();
    this.set({ recording: false });
    if (take) this.events.recorded?.(seg, take);
  }
}

/** Real clock backed by performance.now and setTimeout. Removes its abort listener when done. */
export const realClock: Clock = {
  now: () => performance.now(),
  sleep: (ms, signal) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(abortError());
      const onAbort = () => {
        clearTimeout(t);
        reject(abortError());
      };
      const t = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, Math.max(0, ms));
      signal.addEventListener('abort', onAbort, { once: true });
    }),
};
