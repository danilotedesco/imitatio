import type { WaitSettings } from './types';

/**
 * Length of the learner's practice window after a segment was played.
 * Returns milliseconds, or null for manual mode (wait until the user continues).
 * `audioMs` is the measured playback duration of the segment (from the
 * engine's start/end events), never a per-sentence guess.
 */
export function computeWaitMs(audioMs: number, s: WaitSettings): number | null {
  switch (s.mode) {
    case 'manual':
      return null;
    case 'fixed':
      return Math.max(0, Math.round(s.fixedSeconds * 1000));
    case 'proportional': {
      const min = Math.max(0, s.minSeconds * 1000);
      const max = Math.max(min, s.maxSeconds * 1000);
      const raw = Math.max(0, audioMs) * Math.max(0, s.multiplier);
      return Math.round(Math.min(max, Math.max(min, raw)));
    }
  }
}

/** Rough speaking-time estimate, only used for watchdog timeouts. */
export function estimateSpeechMs(text: string, rate = 1): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.round(((words / 2.5) * 1000) / Math.max(0.25, rate));
}
