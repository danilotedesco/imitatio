import type { WaitSettings } from './types';

/**
 * Length of the learner's practice window after a segment was played.
 * Returns milliseconds, or null for manual mode (wait until the user continues).
 *
 * Adaptive ("proportional") mode:
 *   wait = clamp(audioMs × multiplier + prepSeconds, minSeconds, maxSeconds)
 *
 * `audioMs` is the measured playback duration of the segment (from the
 * engine's start/end events, or the length of an audio clip), never a
 * per-sentence guess. The formula is an engineering design choice that gives
 * longer turns for longer models; it is not a scientifically validated timing
 * rule (see docs/PEDAGOGICAL_DESIGN.md).
 */
export function computeWaitMs(audioMs: number, s: WaitSettings): number | null {
  switch (s.mode) {
    case 'manual':
      return null;
    case 'fixed':
      return Math.max(0, Math.round(finite(s.fixedSeconds) * 1000));
    case 'proportional': {
      const min = Math.max(0, finite(s.minSeconds) * 1000);
      const max = Math.max(min, finite(s.maxSeconds) * 1000);
      const prep = Math.max(0, finite(s.prepSeconds ?? 0) * 1000);
      const raw = Math.max(0, finite(audioMs)) * Math.max(0, finite(s.multiplier)) + prep;
      return Math.round(Math.min(max, Math.max(min, raw)));
    }
  }
}

function finite(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

/**
 * How much of a manual (open-ended) turn is credited as speaking opportunity
 * in the statistics. Without a cap, leaving the app on "Your turn" for an hour
 * would count as an hour of speaking practice.
 */
export function manualTurnCreditMs(elapsedMs: number, audioMs: number, s: WaitSettings): number {
  const cap = Math.max(finite(s.maxSeconds) * 1000, finite(audioMs) * 2, 5000);
  return Math.max(0, Math.min(elapsedMs, cap));
}

/** Rough speaking-time estimate, only used for watchdog timeouts. */
export function estimateSpeechMs(text: string, rate = 1): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.round(((words / 2.5) * 1000) / Math.max(0.25, rate));
}
