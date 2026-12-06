import { computeWaitMs } from './timing';
import type { PracticeSettings, Segment } from './types';

/** Something that can speak text and report how long playback actually took. */
export interface Speaker {
  speak(text: string, opts: { lang: string; rate: number }, signal: AbortSignal): Promise<{ durationMs: number }>;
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
  listened?: (ms: number) => void;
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

/** The ordered steps for one segment under the given settings. Pure; unit-tested. */
export function planSegment(seg: Segment, s: PracticeSettings, isLast: boolean): Step[] {
  const steps: Step[] = [];
  const reps = s.mode === 'listen' ? 1 : Math.max(1, Math.round(s.repetitions));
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
 * previous / next / manual continue at any point.
 *
 * Pausing during playback restarts that playback on resume (speech engines
 * cannot reliably resume mid-utterance); pausing during a countdown keeps the
 * remaining time.
 */
export class PracticeEngine {
  private segments: Segment[];
  private settings: PracticeSettings;
  private deps: EngineDeps;
  private events: EngineEvents;
  private stepIdx = 0;
  private controller: AbortController | null = null;
  private manualResolve: (() => void) | null = null;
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
      repetitions: this.repsFor(settings),
      phaseStartedAt: 0,
      phaseDurationMs: null,
      pausedRemainingMs: null,
      lastAudioMs: null,
      recording: false,
      error: null,
    };
  }

  private repsFor(s: PracticeSettings) {
    return s.mode === 'listen' ? 1 : Math.max(1, Math.round(s.repetitions));
  }

  get current(): Segment | undefined {
    return this.segments[this.state.index];
  }

  get length() {
    return this.segments.length;
  }

  private set(patch: Partial<EngineState>) {
    this.state = { ...this.state, ...patch };
    this.events.state?.(this.state);
  }

  /** Update settings; takes effect from the next step (current segment plan is rebuilt). */
  updateSettings(s: PracticeSettings) {
    const wasRunning = this.state.status === 'running';
    this.settings = s;
    this.set({ repetitions: this.repsFor(s) });
    if (wasRunning) this.restartSegment(true);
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
    if (phaseDurationMs !== null && (phase === 'wait' || phase === 'gap' || phase === 'leadin')) {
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

  /** Manual continue: ends a manual wait or skips the current countdown. */
  continue() {
    if (this.manualResolve) {
      const r = this.manualResolve;
      this.manualResolve = null;
      r();
      return;
    }
    if (this.state.status !== 'running' && this.state.phase === 'await-next') this.next();
  }

  next() {
    if (this.state.index >= this.segments.length - 1) return;
    this.goTo(this.state.index + 1);
  }

  prev() {
    if (this.state.index <= 0) {
      this.goTo(0);
      return;
    }
    this.goTo(this.state.index - 1);
  }

  /** Replay the current segment from its first step. */
  repeat() {
    this.restartSegment(true);
  }

  goTo(index: number) {
    const i = Math.min(Math.max(0, index), this.segments.length - 1);
    const wasRunning = this.state.status === 'running';
    this.halt();
    this.stepIdx = 0;
    this.set({ index: i, rep: 0, lastAudioMs: null, pausedRemainingMs: null, phase: 'idle', phaseDurationMs: null, status: wasRunning ? 'running' : this.state.status === 'finished' ? 'idle' : this.state.status });
    if (wasRunning) this.startLoop();
  }

  setSegments(segments: Segment[], index = 0) {
    this.halt();
    this.segments = segments;
    this.stepIdx = 0;
    this.set({ index: Math.min(Math.max(0, index), Math.max(0, segments.length - 1)), status: 'idle', phase: 'idle', pausedRemainingMs: null, lastAudioMs: null });
  }

  destroy() {
    this.halt();
    this.events = {};
  }

  private restartSegment(keepRunning: boolean) {
    const wasRunning = this.state.status === 'running';
    this.halt();
    this.stepIdx = 0;
    this.set({ rep: 0, pausedRemainingMs: null, lastAudioMs: null, phase: 'idle' });
    if (keepRunning && (wasRunning || this.state.status !== 'finished')) this.startLoop();
  }

  private halt() {
    this.runId++;
    this.controller?.abort();
    this.controller = null;
    this.manualResolve = null;
    this.deps.speaker.cancel();
    if (this.state.recording) {
      this.deps.recorder?.cancel();
      this.set({ recording: false });
    }
  }

  private startLoop() {
    const controller = new AbortController();
    this.controller = controller;
    const id = ++this.runId;
    this.set({ status: 'running', error: null });
    this.loop(controller.signal, id).catch((e) => {
      if (isAbort(e) || id !== this.runId) return;
      this.halt();
      this.set({ status: 'paused', phase: 'idle', error: e instanceof Error ? e.message : String(e) });
    });
  }

  private timed(phase: StepKind, rep: number, ms: number, signal: AbortSignal) {
    const remaining = this.state.pausedRemainingMs;
    const duration = remaining !== null ? remaining : ms;
    this.set({ phase, rep, phaseStartedAt: this.deps.clock.now(), phaseDurationMs: duration, pausedRemainingMs: null });
    return new Promise<void>((resolve, reject) => {
      // continue() can end the countdown early.
      this.manualResolve = resolve;
      this.deps.clock.sleep(duration, signal).then(resolve, reject);
    }).finally(() => {
      this.manualResolve = null;
    });
  }

  private waitManual(phase: StepKind, rep: number, signal: AbortSignal) {
    this.set({ phase, rep, phaseStartedAt: this.deps.clock.now(), phaseDurationMs: null, pausedRemainingMs: null });
    return new Promise<void>((resolve, reject) => {
      this.manualResolve = resolve;
      signal.addEventListener('abort', () => reject(abortError()), { once: true });
    });
  }

  private async loop(signal: AbortSignal, id: number) {
    const s = () => this.settings;
    while (this.state.index < this.segments.length) {
      const seg = this.segments[this.state.index];
      const isLast = this.state.index === this.segments.length - 1;
      const steps = planSegment(seg, s(), isLast);
      while (this.stepIdx < steps.length) {
        if (signal.aborted || id !== this.runId) throw abortError();
        const step = steps[this.stepIdx];
        await this.runStep(step, seg, signal);
        if (signal.aborted || id !== this.runId) throw abortError();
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
    this.stepIdx = 0;
    this.set({ status: 'finished', phase: 'finished', phaseDurationMs: null });
  }

  private async runStep(step: Step, seg: Segment, signal: AbortSignal) {
    const st = this.settings;
    const { speaker, recorder } = this.deps;
    switch (step.kind) {
      case 'leadin':
      case 'gap':
        await this.timed(step.kind, step.rep, step.ms ?? 0, signal);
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
        if (recordDuringPlay) await this.startRecording();
        const r = await speaker.speak(seg.text, { lang: this.deps.lang, rate: st.rate }, signal);
        this.set({ lastAudioMs: r.durationMs });
        this.events.listened?.(r.durationMs);
        if (recordDuringPlay) {
          this.events.spoke?.(r.durationMs);
          await this.finishRecording(seg);
        }
        return;
      }
      case 'wait': {
        const ms = computeWaitMs(this.state.lastAudioMs ?? 0, st.wait);
        if (st.cues) this.events.cue?.();
        const rec = st.record && !!recorder;
        if (rec) await this.startRecording();
        const started = this.deps.clock.now();
        if (ms === null) await this.waitManual('wait', step.rep, signal);
        else await this.timed('wait', step.rep, ms, signal);
        this.events.spoke?.(this.deps.clock.now() - started);
        if (rec) await this.finishRecording(seg);
        return;
      }
      case 'await-next':
        await this.waitManual('await-next', step.rep, signal);
        return;
    }
  }

  private async startRecording() {
    try {
      await this.deps.recorder!.start();
      this.set({ recording: true });
    } catch (e) {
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

/** Real clock backed by performance.now and setTimeout. */
export const realClock: Clock = {
  now: () => performance.now(),
  sleep: (ms, signal) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(abortError());
      const t = setTimeout(resolve, ms);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          reject(abortError());
        },
        { once: true },
      );
    }),
};
