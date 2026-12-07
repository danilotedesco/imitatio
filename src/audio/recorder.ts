import { abortError, type RecorderLike } from '../core/practice';

/**
 * Microphone recorder (MediaRecorder). The microphone is only opened after the
 * user explicitly enables recording or presses "Record attempt", and it is
 * released (all tracks stopped, so the browser's microphone indicator turns
 * off) whenever practice stops running. Recordings stay on this device.
 */
export function recordingSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
}

function pickMime(): string | undefined {
  const types = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'];
  return types.find((t) => MediaRecorder.isTypeSupported?.(t));
}

export class MicRecorder implements RecorderLike {
  private stream: MediaStream | null = null;
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;

  /** Incremented by close(); an open() still waiting for getUserMedia when the recorder is closed must not keep the stream. */
  private generation = 0;
  private opening: Promise<void> | null = null;

  /** Opens the microphone (prompts for permission the first time). */
  async open() {
    if (this.stream) return;
    if (!this.opening) {
      const gen = this.generation;
      const p = this.acquire(gen).finally(() => {
        if (this.opening === p) this.opening = null;
      });
      this.opening = p;
    }
    return this.opening;
  }

  private async acquire(gen: number) {
    if (!recordingSupported()) throw new Error('Recording is not supported in this browser.');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      const name = (e as DOMException)?.name;
      if (name === 'NotAllowedError') throw new Error('Microphone permission was denied. Allow it in your browser settings to record.');
      if (name === 'NotFoundError') throw new Error('No microphone was found.');
      if (name === 'NotReadableError') throw new Error('The microphone is in use by another application.');
      if (name === 'SecurityError') throw new Error('Recording needs a secure (https) connection.');
      throw new Error('The microphone could not be opened.');
    }
    if (gen !== this.generation) {
      // Closed (paused, stopped, left the screen) while permission or the device was pending:
      // release at once so the microphone indicator does not stay on.
      stream.getTracks().forEach((t) => t.stop());
      throw abortError();
    }
    this.stream = stream;
    // If the device is unplugged or permission is revoked, open again next time.
    stream.getTracks().forEach((t) => t.addEventListener('ended', () => {
      if (this.stream === stream && stream.getTracks().every((x) => x.readyState === 'ended')) this.stream = null;
    }));
  }

  get isOpen() {
    return !!this.stream;
  }

  async start() {
    const gen = this.generation;
    await this.open();
    if (gen !== this.generation || !this.stream) throw abortError();
    if (this.rec && this.rec.state !== 'inactive') this.rec.stop();
    this.chunks = [];
    const mime = pickMime();
    this.rec = new MediaRecorder(this.stream!, mime ? { mimeType: mime } : undefined);
    this.rec.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.rec.start();
    this.startedAt = performance.now();
  }

  stop(): Promise<{ blob: Blob; durationMs: number } | null> {
    const rec = this.rec;
    if (!rec || rec.state === 'inactive') return Promise.resolve(null);
    return new Promise((resolve) => {
      rec.onstop = () => {
        const blob = new Blob(this.chunks, { type: rec.mimeType || 'audio/webm' });
        this.chunks = [];
        resolve(blob.size ? { blob, durationMs: Math.round(performance.now() - this.startedAt) } : null);
      };
      rec.stop();
    });
  }

  cancel() {
    if (this.rec && this.rec.state !== 'inactive') {
      this.rec.onstop = null;
      this.rec.stop();
    }
    this.chunks = [];
  }

  /** Release the microphone: stop every track. Safe to call repeatedly. */
  close() {
    this.generation++;
    this.opening = null;
    this.cancel();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.rec = null;
  }

  release() {
    this.close();
  }

  /** Ask for permission (if needed) and immediately release the microphone again. */
  async checkPermission() {
    await this.open();
    this.close();
  }
}

let ctx: AudioContext | null = null;

/** Must be called from a user gesture on iOS before cues can play. */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    /* no Web Audio */
  }
}

/** Short soft tone that signals "your turn". */
export function playCue() {
  if (!ctx) unlockAudio();
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = 880;
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.2);
}

/** Play a blob and resolve when it ends (used for "compare" playback). */
export function playBlob(blob: Blob, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      URL.revokeObjectURL(url);
      fn();
    };
    const onAbort = () => {
      a.pause();
      finish(resolve);
    };
    if (signal?.aborted) return finish(resolve);
    signal?.addEventListener('abort', onAbort, { once: true });
    a.onended = () => finish(resolve);
    a.onerror = () => finish(() => reject(new Error('This recording could not be played in this browser.')));
    a.play().catch((e) => finish(() => reject(e)));
  });
}
