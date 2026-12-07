import { abortError, type SpeakOptions, type Speaker } from '../core/practice';

/**
 * Plays intervals of an imported recording (a real speaker's audio) through the
 * same Speaker interface as synthetic speech, so Listen / Repeat / Shadow all
 * work with human audio. Intervals are set by the learner; there is no
 * automatic text–audio alignment.
 *
 * Playback rate uses the media element's playbackRate with pitch preserved
 * where the browser supports it.
 */
export const AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.aac', '.wav', '.ogg', '.oga', '.opus', '.webm', '.flac'];

export function isAudioFileName(name: string): boolean {
  const n = name.toLowerCase();
  return AUDIO_EXTENSIONS.some((e) => n.endsWith(e));
}

/** Whether this browser reports it can probably/maybe play the type ('' = no). */
export function canPlayAudioType(mime: string): boolean {
  if (typeof document === 'undefined') return false;
  if (!mime) return true; // unknown: let the decoder try
  return document.createElement('audio').canPlayType(mime) !== '';
}

export function readAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio();
    a.preload = 'metadata';
    const done = (fn: () => void) => {
      URL.revokeObjectURL(url);
      fn();
    };
    a.onloadedmetadata = () => {
      const d = a.duration;
      if (Number.isFinite(d) && d > 0) done(() => resolve(d));
      else done(() => reject(new Error('The length of this recording could not be read.')));
    };
    a.onerror = () => done(() => reject(new Error('This audio file could not be decoded by this browser.')));
    a.src = url;
  });
}

export class ClipSpeaker implements Speaker {
  readonly audio: HTMLAudioElement;
  private url: string;
  private unlocked = false;
  /** Incremented whenever speak() takes over the element, so a pending unlock never pauses real playback. */
  private generation = 0;

  constructor(blob: Blob) {
    this.url = URL.createObjectURL(blob);
    this.audio = new Audio(this.url);
    this.audio.preload = 'auto';
    (this.audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
  }

  /**
   * iOS Safari only allows playback started from a user gesture. Call this
   * synchronously inside a tap/click handler before the engine starts.
   */
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    const a = this.audio;
    const prev = a.muted;
    const gen = this.generation;
    a.muted = true;
    a.play().then(
      () => {
        // speak() may already have started a clip; leave it alone then.
        if (gen !== this.generation) return;
        a.pause();
        a.muted = prev;
      },
      () => {
        if (gen === this.generation) a.muted = prev;
        this.unlocked = false;
      },
    );
  }

  cancel() {
    this.audio.pause();
  }

  dispose() {
    this.audio.pause();
    this.audio.removeAttribute('src');
    URL.revokeObjectURL(this.url);
  }

  async speak(_text: string, opts: SpeakOptions, signal: AbortSignal): Promise<{ durationMs: number }> {
    const clip = opts.clip;
    if (!clip || !(clip.end > clip.start)) throw new Error('This segment has no audio interval. Set its start and end in the audio editor.');
    const a = this.audio;
    if (signal.aborted) throw abortError();
    this.generation++;
    a.playbackRate = Math.min(4, Math.max(0.25, opts.rate || 1));
    a.muted = false;
    await seek(a, clip.start, signal);
    const started = performance.now();
    try {
      await a.play();
    } catch (e) {
      if ((e as DOMException)?.name === 'NotAllowedError') throw new Error('The browser blocked audio playback. Press play again.');
      throw new Error('This recording could not be played.');
    }
    try {
      // Poll until the interval end. Guard against playback that stops on its
      // own (another tab or the OS took the audio, headphones unplugged, a
      // stalled decoder): try to resume once, then report an error instead of
      // waiting forever.
      let lastTime = a.currentTime;
      let still = 0;
      let resumed = false;
      for (;;) {
        if (signal.aborted) throw abortError();
        if (a.ended) break;
        const left = (clip.end - a.currentTime) / a.playbackRate;
        if (left <= 0.015) break;
        if (a.paused && !resumed) {
          resumed = true;
          await a.play().catch(() => undefined);
        }
        const step = Math.min(250, left * 1000);
        await sleep(step, signal);
        if (a.currentTime === lastTime) {
          still += step;
          if (still >= 4000) throw new Error('Playback of the recording stopped. Press play to try again.');
        } else {
          still = 0;
          lastTime = a.currentTime;
        }
      }
    } finally {
      a.pause();
    }
    return { durationMs: Math.round(performance.now() - started) };
  }
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(t);
      reject(abortError());
    };
    const t = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function seek(a: HTMLAudioElement, t: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (Math.abs(a.currentTime - t) < 0.01 && a.readyState >= 2) return resolve();
    const cleanup = () => {
      a.removeEventListener('seeked', onSeeked);
      a.removeEventListener('error', onError);
      signal.removeEventListener('abort', onAbort);
      clearTimeout(timer);
    };
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('This recording could not be read.'));
    };
    const onAbort = () => {
      cleanup();
      reject(abortError());
    };
    // Some browsers do not fire "seeked" before data is loaded; do not hang.
    const timer = setTimeout(onSeeked, 3000);
    a.addEventListener('seeked', onSeeked);
    a.addEventListener('error', onError);
    signal.addEventListener('abort', onAbort, { once: true });
    a.currentTime = t;
  });
}
