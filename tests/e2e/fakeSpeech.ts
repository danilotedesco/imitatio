import type { Page } from '@playwright/test';

/**
 * Replaces the browser's speechSynthesis with a deterministic fake so the
 * practice flow can be tested headlessly: each utterance "plays" for
 * `msPerChar` × length ÷ rate milliseconds and fires start/end events, like
 * a real engine. Spoken items are logged in window.__spoken.
 */
export async function installFakeSpeech(page: Page, msPerChar = 25) {
  await page.addInitScript((msPerChar: number) => {
    const voices = [
      { name: 'Test Voice US', lang: 'en-US', voiceURI: 'test-en-us', localService: true, default: true },
      { name: 'Test Voice GB', lang: 'en-GB', voiceURI: 'test-en-gb', localService: true, default: false },
      { name: 'Test Voz BR', lang: 'pt-BR', voiceURI: 'test-pt-br', localService: true, default: false },
      { name: 'Test Voce IT', lang: 'it-IT', voiceURI: 'test-it-it', localService: true, default: false },
      { name: 'Test Online FR', lang: 'fr-FR', voiceURI: 'test-fr-online', localService: false, default: false },
    ];
    const w = window as unknown as Record<string, unknown>;
    const spoken: { text: string; lang: string; rate: number; start: number; end?: number; cancelled?: boolean }[] = [];
    w.__spoken = spoken;
    let current: { u: any; timer: number; entry: (typeof spoken)[number] } | null = null;
    const queue: any[] = [];
    // Highest number of utterances waiting or playing at once (2+ would mean two practice loops).
    w.__maxQueue = 0;
    const startNext = () => {
      if (current || !queue.length) return;
      const u = queue.shift();
      const entry: (typeof spoken)[number] = { text: u.text, lang: u.lang, rate: u.rate, start: performance.now() };
      spoken.push(entry);
      const ms = (u.text.length * msPerChar) / (u.rate || 1);
      setTimeout(() => u.onstart?.({}), 5);
      const timer = window.setTimeout(() => {
        entry.end = performance.now();
        current = null;
        u.onend?.({});
        startNext();
      }, ms + 5);
      current = { u, timer, entry };
    };
    const synth = {
      speaking: false,
      paused: false,
      pending: false,
      getVoices: () => voices,
      speak(u: any) {
        queue.push(u);
        w.__maxQueue = Math.max(w.__maxQueue as number, queue.length + (current ? 1 : 0));
        startNext();
      },
      cancel() {
        queue.length = 0;
        if (current) {
          clearTimeout(current.timer);
          current.entry.cancelled = true;
          const u = current.u;
          current = null;
          u.onerror?.({ error: 'interrupted' });
        }
      },
      pause() {},
      resume() {},
      addEventListener() {},
      removeEventListener() {},
      onvoiceschanged: null,
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    class FakeUtterance {
      text: string;
      lang = '';
      rate = 1;
      voice: unknown = null;
      onstart: ((e: unknown) => void) | null = null;
      onend: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance, configurable: true });
  }, msPerChar);
}

export const TEXT = 'The first sentence is short. Dr. Smith wrote the second sentence carefully. Here is a third one.\n\n# Part two\n\nA new chapter begins here. It has two sentences.';
