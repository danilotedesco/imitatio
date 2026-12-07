import { abortError, type SpeakOptions, type Speaker } from '../core/practice';
import { estimateSpeechMs } from '../core/timing';
import { baseLang, findLanguage } from '../core/languages';

/**
 * Text-to-speech through the browser's / operating system's voices (Web Speech API).
 *
 * Privacy: voices reported with `localService === true` are synthesised by a
 * local engine. Voices with `localService === false` are remote services of
 * the browser or OS vendor (for example Chrome's "Google …" voices or Edge's
 * "… Online (Natural)" voices): the text is sent to that vendor and a network
 * connection is needed. The flag is reported by the browser and Imitatio
 * cannot verify it, so the app labels remote voices but makes no guarantee
 * about what any vendor's engine does.
 */

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

let cachedVoices: SpeechSynthesisVoice[] = [];

/** Load voices; some browsers populate the list asynchronously. */
export function loadVoices(timeoutMs = 2000): Promise<SpeechSynthesisVoice[]> {
  if (!speechSupported()) return Promise.resolve([]);
  const now = speechSynthesis.getVoices();
  if (now.length) {
    cachedVoices = now;
    return Promise.resolve(now);
  }
  return new Promise((resolve) => {
    const done = () => {
      cachedVoices = speechSynthesis.getVoices();
      resolve(cachedVoices);
    };
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, timeoutMs);
  });
}

export function onVoicesChanged(cb: () => void): () => void {
  if (!speechSupported()) return () => undefined;
  const h = () => {
    cachedVoices = speechSynthesis.getVoices();
    cb();
  };
  speechSynthesis.addEventListener('voiceschanged', h);
  return () => speechSynthesis.removeEventListener('voiceschanged', h);
}

const QUALITY_HINTS = /(natural|neural|premium|enhanced|siri|online|google|wavenet|studio)/i;
const LOW_QUALITY = /(compact|espeak|eloquence|novelty|bad news|bells|boing|bubbles|cellos|whisper|zarvox|trinoids|jester|organ|superstar|wobble|albert|fred|junior|ralph|kathy|bahh)/i;

export function voiceQuality(v: SpeechSynthesisVoice): number {
  let q = 0;
  if (QUALITY_HINTS.test(v.name)) q += 2;
  if (LOW_QUALITY.test(v.name)) q -= 3;
  if (v.localService) q += 0.5; // works offline
  return q;
}

function normTag(t: string) {
  return t.replace('_', '-').toLowerCase();
}

/**
 * How a voice relates to the requested language option:
 *  - 'exact':  listed for the option (e.g. en-GB for English (British); es-US for Latin American Spanish)
 *  - 'accent': same language, different regional accent (e.g. en-US for English (British)) — offered, but labelled
 *  - 'approx': a different language used as a documented approximation (Italian for Latin) — labelled
 *  - null:     unrelated; never used
 */
export type VoiceMatch = 'exact' | 'accent' | 'approx' | null;

export function voiceMatch(tag: string, v: Pick<SpeechSynthesisVoice, 'lang'>): VoiceMatch {
  const opt = findLanguage(tag);
  const vl = normTag(v.lang);
  for (const want of opt.voiceLangs) {
    const w = want.toLowerCase();
    const match = w.includes('-') ? vl === w : baseLang(vl) === w;
    if (match) return baseLang(vl) === baseLang(tag) ? 'exact' : 'approx';
  }
  return baseLang(vl) === baseLang(tag) ? 'accent' : null;
}

/** Voices usable for a language option, best first. Exact regional matches rank above other accents and approximations. */
export function voicesFor(tag: string, voices = cachedVoices): SpeechSynthesisVoice[] {
  const opt = findLanguage(tag);
  const ranked: { v: SpeechSynthesisVoice; score: number }[] = [];
  for (const v of voices) {
    const m = voiceMatch(tag, v);
    if (!m) continue;
    const vl = normTag(v.lang);
    const listed = opt.voiceLangs.findIndex((w) => (w.includes('-') ? vl === w.toLowerCase() : baseLang(vl) === w.toLowerCase()));
    const score = m === 'accent' ? 10 : 100 - Math.max(0, listed) * 10;
    ranked.push({ v, score: score + voiceQuality(v) });
  }
  return ranked.sort((a, b) => b.score - a.score || a.v.name.localeCompare(b.v.name)).map((r) => r.v);
}

/** True when the voice speaks a different language than requested (e.g. Italian for Latin). */
export function isApproximateVoice(tag: string, v: SpeechSynthesisVoice): boolean {
  return baseLang(v.lang) !== baseLang(tag);
}

/** True when the voice speaks the same language with a different regional accent than requested. */
export function isOtherAccent(tag: string, v: SpeechSynthesisVoice): boolean {
  return voiceMatch(tag, v) === 'accent';
}

/** The voice that will be used for a language: the learner's choice if installed, otherwise the best match. */
export function resolveVoice(tag: string, chosenUri: string | undefined, voices = cachedVoices): SpeechSynthesisVoice | undefined {
  const list = voicesFor(tag, voices);
  return list.find((v) => v.voiceURI === chosenUri) ?? list[0];
}

/** Split long text into chunks the engines handle reliably (Chrome cuts off ~15 s utterances). */
export function chunkForSpeech(text: string, max = 220): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let rest = text;
  while (rest.length > max) {
    const slice = rest.slice(0, max);
    let cut = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('; '), slice.lastIndexOf(', '), slice.lastIndexOf(': '));
    if (cut < max * 0.4) cut = slice.lastIndexOf(' ');
    if (cut <= 0) cut = max - 1;
    out.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  if (rest) out.push(rest);
  return out;
}

export class WebSpeechSpeaker implements Speaker {
  /** voiceURI per language tag chosen by the user. */
  constructor(private voiceFor: (lang: string) => string | undefined) {}

  // Keep references so utterances are not garbage-collected mid-speech (Chrome bug).
  private live = new Set<SpeechSynthesisUtterance>();

  cancel() {
    if (speechSupported()) speechSynthesis.cancel();
  }

  async speak(text: string, opts: SpeakOptions, signal: AbortSignal) {
    if (!speechSupported()) throw new Error('This browser does not support speech synthesis.');
    if (!cachedVoices.length) await loadVoices();
    const voice = resolveVoice(opts.lang, this.voiceFor(opts.lang));
    if (!voice) throw new Error(`No voice for ${findLanguage(opts.lang).label} is installed on this device. Add one in your system's speech settings (see Settings → Voices).`);
    let total = 0;
    for (const chunk of chunkForSpeech(text)) {
      if (signal.aborted) throw abortError();
      total += await this.speakOne(chunk, voice, opts.rate, signal);
    }
    return { durationMs: total };
  }

  private speakOne(text: string, voice: SpeechSynthesisVoice, rate: number, signal: AbortSignal): Promise<number> {
    return new Promise((resolve, reject) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = rate;
      this.live.add(u);
      let startedAt = 0;
      let settled = false;
      const callAt = performance.now();
      const estimate = estimateSpeechMs(text, rate);
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(startWatch);
        clearTimeout(endWatch);
        this.live.delete(u);
        signal.removeEventListener('abort', onAbort);
        fn();
      };
      const onAbort = () => finish(() => reject(abortError()));
      signal.addEventListener('abort', onAbort, { once: true });
      u.onstart = () => {
        startedAt = performance.now();
      };
      u.onend = () => finish(() => resolve(Math.round(performance.now() - (startedAt || callAt))));
      u.onerror = (ev) => {
        if (ev.error === 'interrupted' || ev.error === 'canceled') finish(() => reject(abortError()));
        else finish(() => reject(new Error(speechErrorMessage(ev.error))));
      };
      // If speech never starts (no user gesture on iOS, engine stuck), fail clearly.
      const startWatch = setTimeout(() => {
        if (!startedAt && !settled) {
          speechSynthesis.cancel();
          finish(() => reject(new Error('Speech did not start. Tap play again; if it persists, check your device volume and speech settings.')));
        }
      }, 8000 + estimate);
      // Some engines never fire "end": stop waiting after a generous limit.
      const endWatch = setTimeout(() => finish(() => resolve(Math.round(performance.now() - (startedAt || callAt)))), 15000 + estimate * 3);
      speechSynthesis.speak(u);
    });
  }
}

function speechErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
      return 'The browser blocked speech. Press play to start it with a tap or click.';
    case 'language-unavailable':
    case 'voice-unavailable':
      return 'The selected voice is not available. Choose another voice in Settings.';
    case 'audio-busy':
    case 'audio-hardware':
      return 'The audio device is busy or unavailable.';
    case 'network':
      return 'This voice needs an internet connection. Choose an offline voice or reconnect.';
    default:
      return `Speech failed (${code}).`;
  }
}

/** Speak a short preview sentence once. */
export async function previewVoice(voice: SpeechSynthesisVoice, text: string, rate = 1) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = rate;
  speechSynthesis.speak(u);
}

export const PREVIEW_TEXT: Record<string, string> = {
  en: 'Listen carefully, then repeat after me.',
  fr: 'Écoutez attentivement, puis répétez après moi.',
  it: 'Ascolta attentamente, poi ripeti dopo di me.',
  es: 'Escucha con atención y luego repite después de mí.',
  pt: 'Ouça com atenção e depois repita depois de mim.',
  de: 'Hör genau zu und sprich mir dann nach.',
  la: 'Audi diligenter, deinde post me repete.',
};
