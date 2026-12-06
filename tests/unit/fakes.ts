import { abortError, type Clock, type RecorderLike, type Speaker } from '../../src/core/practice';

/** Deterministic clock: time only moves when advance() is called. */
export class FakeClock implements Clock {
  t = 0;
  private timers: { at: number; fn: () => void; id: number }[] = [];
  private seq = 0;
  now = () => this.t;
  sleep = (ms: number, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(abortError());
      const id = ++this.seq;
      this.timers.push({ at: this.t + ms, fn: resolve, id });
      signal.addEventListener('abort', () => {
        this.timers = this.timers.filter((x) => x.id !== id);
        reject(abortError());
      }, { once: true });
    });
  async flush() {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  }
  /** Advance time in small steps, firing due timers and flushing microtasks. */
  async advance(ms: number, step = 10) {
    const end = this.t + ms;
    await this.flush();
    while (this.t < end) {
      this.t = Math.min(end, this.t + step);
      const due = this.timers.filter((x) => x.at <= this.t).sort((a, b) => a.at - b.at);
      this.timers = this.timers.filter((x) => x.at > this.t);
      for (const d of due) d.fn();
      await this.flush();
    }
  }
}

/** Speaker that "speaks" for a fixed ms per character on the fake clock. */
export class FakeSpeaker implements Speaker {
  spoken: { text: string; lang: string; rate: number; at: number; clip?: { start: number; end: number } }[] = [];
  cancels = 0;
  constructor(private clock: FakeClock, private msPerChar = 10) {}
  async speak(text: string, opts: { lang: string; rate: number; clip?: { start: number; end: number } }, signal: AbortSignal) {
    this.spoken.push({ text, ...opts, at: this.clock.t });
    const ms = opts.clip ? Math.round(((opts.clip.end - opts.clip.start) * 1000) / opts.rate) : Math.round((text.length * this.msPerChar) / opts.rate);
    await this.clock.sleep(ms, signal);
    return { durationMs: ms };
  }
  cancel() {
    this.cancels++;
  }
}

export class FakeRecorder implements RecorderLike {
  starts = 0;
  stops = 0;
  cancels = 0;
  releases = 0;
  release() {
    this.releases++;
  }
  async start() {
    this.starts++;
  }
  async stop() {
    this.stops++;
    return { blob: new Blob(['x']), durationMs: 500 };
  }
  cancel() {
    this.cancels++;
  }
}
