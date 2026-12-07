import type { PracticeMode, PracticeSettings, SessionRecord } from './types';

/**
 * Collects the activity of one practice session from engine events.
 *
 * - Active time counts only while the engine is running; paused, idle and
 *   finished time is excluded.
 * - Sessions with almost no activity (abandoned on open) are not recorded.
 * - Durations are measured with the injected clock (performance.now in the
 *   app, a fake clock in tests).
 */
export const MIN_SESSION_ACTIVE_MS = 3000;

export interface SessionMeta {
  id: string;
  docId: string;
  startedAt: number; // epoch ms
  date: string; // local YYYY-MM-DD
  appVersion: string;
  guided?: string;
  review?: boolean;
}

export class SessionTracker {
  private runningSince: number | null = null;
  private rec: Omit<SessionRecord, 'endedAt' | 'settings'> & { settings: SessionRecord['settings'] | null };

  constructor(meta: SessionMeta, private now: () => number) {
    this.rec = {
      id: meta.id,
      docId: meta.docId,
      startedAt: meta.startedAt,
      date: meta.date,
      guided: meta.guided,
      review: meta.review,
      appVersion: meta.appVersion,
      modes: [],
      activeMs: 0,
      listenMs: 0,
      speakOpportunityMs: 0,
      recordedMs: 0,
      plays: 0,
      segmentsCompleted: 0,
      reviewsRated: 0,
      settings: null,
    };
  }

  /** Call on every engine status change. */
  status(s: 'idle' | 'running' | 'paused' | 'finished', settings: PracticeSettings) {
    if (s === 'running') {
      if (this.runningSince === null) this.runningSince = this.now();
      this.noteSettings(settings);
    } else this.stopClock();
  }

  private stopClock() {
    if (this.runningSince !== null) {
      this.rec.activeMs += Math.max(0, this.now() - this.runningSince);
      this.runningSince = null;
    }
  }

  noteSettings(s: PracticeSettings) {
    if (!this.rec.modes.includes(s.mode)) this.rec.modes.push(s.mode as PracticeMode);
    // Keep the settings in force when the session was last running.
    this.rec.settings = {
      rate: s.rate,
      level: s.level,
      repetitions: s.repetitions,
      waitMode: s.wait.mode,
      multiplier: s.wait.multiplier,
      prepSeconds: s.wait.prepSeconds ?? 0,
      minSeconds: s.wait.minSeconds,
      maxSeconds: s.wait.maxSeconds,
      fixedSeconds: s.wait.fixedSeconds,
      record: s.record,
      hideText: s.hideText,
    };
  }

  listened(ms: number) {
    this.rec.listenMs += Math.max(0, ms);
  }
  played() {
    this.rec.plays += 1;
  }
  spoke(ms: number) {
    this.rec.speakOpportunityMs += Math.max(0, ms);
  }
  recorded(ms: number) {
    this.rec.recordedMs += Math.max(0, ms);
  }
  segmentCompleted() {
    this.rec.segmentsCompleted += 1;
  }
  reviewRated() {
    this.rec.reviewsRated += 1;
  }

  setGuided(preset: string | undefined) {
    if (preset) this.rec.guided = preset;
  }

  get id() {
    return this.rec.id;
  }

  get activeMs() {
    return this.rec.activeMs + (this.runningSince !== null ? this.now() - this.runningSince : 0);
  }

  /** Finish the session. Returns null for sessions with no meaningful activity. */
  finish(endedAt: number): SessionRecord | null {
    this.stopClock();
    if (!this.rec.settings) return null;
    if (this.rec.activeMs < MIN_SESSION_ACTIVE_MS && this.rec.plays === 0 && this.rec.reviewsRated === 0) return null;
    return { ...this.rec, settings: this.rec.settings, endedAt };
  }
}
