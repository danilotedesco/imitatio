import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MicRecorder, playBlob } from '../../src/audio/recorder';

/**
 * Microphone lifecycle of the real MicRecorder class against a stubbed
 * getUserMedia / MediaRecorder (no real microphone). Checks that a stream
 * obtained after the recorder was closed is stopped immediately, so the
 * browser's microphone indicator cannot stay on.
 */

class FakeTrack {
  readyState: 'live' | 'ended' = 'live';
  stop() {
    this.readyState = 'ended';
  }
  addEventListener() {}
}

class FakeStream {
  tracks = [new FakeTrack()];
  getTracks() {
    return this.tracks;
  }
}

class FakeMediaRecorder {
  static isTypeSupported = () => true;
  state: 'inactive' | 'recording' = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(public stream: FakeStream) {}
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['x']) });
    this.onstop?.();
  }
}

let pending: { resolve: (s: FakeStream) => void; reject: (e: unknown) => void }[] = [];
const streams: FakeStream[] = [];

beforeEach(() => {
  pending = [];
  streams.length = 0;
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
  vi.stubGlobal('navigator', {
    mediaDevices: {
      getUserMedia: () =>
        new Promise<FakeStream>((resolve, reject) => {
          pending.push({
            resolve: (s) => {
              streams.push(s);
              resolve(s);
            },
            reject,
          });
        }),
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const live = () => streams.flatMap((s) => s.tracks).filter((t) => t.readyState === 'live').length;
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('MicRecorder lifecycle (stubbed microphone)', () => {
  it('opens on start and releases every track on close', async () => {
    const r = new MicRecorder();
    const started = r.start();
    pending[0].resolve(new FakeStream());
    await started;
    expect(live()).toBe(1);
    const take = await r.stop();
    expect(take?.blob.size).toBeGreaterThan(0);
    r.close();
    expect(live()).toBe(0);
    expect(r.isOpen).toBe(false);
  });

  it('closing while permission is pending stops the stream as soon as it arrives', async () => {
    const r = new MicRecorder();
    const started = r.start();
    r.close(); // learner paused / left the screen before the prompt was answered
    pending[0].resolve(new FakeStream());
    await expect(started).rejects.toMatchObject({ name: 'AbortError' });
    expect(live()).toBe(0);
    expect(r.isOpen).toBe(false);
  });

  it('a new open after a cancelled one gets its own stream and keeps it', async () => {
    const r = new MicRecorder();
    const first = r.start();
    r.close();
    const second = r.start();
    expect(pending.length).toBe(2);
    pending[0].resolve(new FakeStream());
    pending[1].resolve(new FakeStream());
    await expect(first).rejects.toMatchObject({ name: 'AbortError' });
    await second;
    expect(live()).toBe(1);
    expect(r.isOpen).toBe(true);
    r.close();
    expect(live()).toBe(0);
  });

  it('concurrent opens share one permission request', async () => {
    const r = new MicRecorder();
    const a = r.open();
    const b = r.open();
    expect(pending.length).toBe(1);
    pending[0].resolve(new FakeStream());
    await Promise.all([a, b]);
    expect(live()).toBe(1);
    r.close();
  });

  it('checkPermission asks and then releases the microphone', async () => {
    const r = new MicRecorder();
    const p = r.checkPermission();
    pending[0].resolve(new FakeStream());
    await p;
    expect(live()).toBe(0);
  });

  it('a denied permission is explained and leaves nothing open', async () => {
    const r = new MicRecorder();
    const p = r.start();
    pending[0].reject(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));
    await expect(p).rejects.toThrow(/permission was denied/);
    await tick();
    expect(live()).toBe(0);
    expect(r.isOpen).toBe(false);
  });
});

describe('playBlob (stubbed Audio element)', () => {
  it('removes its abort listener when playback ends and revokes the object URL', async () => {
    let audio!: { onended: (() => void) | null; pause: () => void; play: () => Promise<void> };
    vi.stubGlobal(
      'Audio',
      class {
        onended: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor() {
          // eslint-disable-next-line @typescript-eslint/no-this-alias
          audio = this as never;
        }
        pause() {}
        play() {
          return Promise.resolve();
        }
      },
    );
    const revoked: string[] = [];
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: (u: string) => revoked.push(u) });
    const ctl = new AbortController();
    const removed = vi.spyOn(ctl.signal, 'removeEventListener');
    const p = playBlob(new Blob(['x']), ctl.signal);
    audio.onended?.();
    await p;
    expect(removed).toHaveBeenCalled();
    ctl.abort(); // late abort after the end must not revoke twice
    expect(revoked).toEqual(['blob:x']);
  });
});
