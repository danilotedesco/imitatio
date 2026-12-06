import { useEffect, useState } from 'react';
import { LANGUAGES, baseLang, findLanguage } from '../../core/languages';
import { isApproximateVoice, loadVoices, onVoicesChanged, previewVoice, PREVIEW_TEXT, speechSupported, voicesFor } from '../../audio/webSpeech';
import { updateSettings, useSettings } from '../../settings';
import { Icon } from './Icon';

export function LanguageSelect({ value, onChange, label = 'Language', id }: { value: string; onChange: (v: string) => void; label?: string; id?: string }) {
  return (
    <label>
      {label}
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l.tag} value={l.tag}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** System voices, refreshed when the browser reports changes. */
export function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (speechSupported() ? speechSynthesis.getVoices() : []));
  const [loaded, setLoaded] = useState(voices.length > 0);
  useEffect(() => {
    let alive = true;
    loadVoices().then((v) => {
      if (!alive) return;
      setVoices(v);
      setLoaded(true);
    });
    const off = onVoicesChanged(() => setVoices(speechSynthesis.getVoices()));
    return () => {
      alive = false;
      off();
    };
  }, []);
  return { voices, loaded };
}

export function VoiceSelect({ lang, compact = false }: { lang: string; compact?: boolean }) {
  const { voices, loaded } = useVoices();
  const settings = useSettings();
  const options = voicesFor(lang, voices);
  const chosen = options.find((v) => v.voiceURI === settings.voices[lang]) ?? options[0];
  const opt = findLanguage(lang);
  if (!speechSupported()) return <p className="notice error">This browser does not support speech synthesis.</p>;
  if (loaded && options.length === 0) {
    return (
      <div className="notice warn small">
        No {opt.label} voice is installed on this device. <a href="#/settings">How to add voices</a>
      </div>
    );
  }
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <label style={{ flex: 1 }}>
          {compact ? 'Voice' : `Voice for ${opt.label}`}
          <select
            value={chosen?.voiceURI ?? ''}
            onChange={(e) => updateSettings((s) => ({ voices: { ...s.voices, [lang]: e.target.value } }))}
            disabled={!options.length}
          >
            {options.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang}){v.localService ? '' : ' · online'}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="icon-btn"
          style={{ alignSelf: 'flex-end' }}
          disabled={!chosen}
          onClick={() => chosen && previewVoice(chosen, PREVIEW_TEXT[baseLang(lang)] ?? PREVIEW_TEXT.en, settings.practice.rate)}
          aria-label="Preview voice"
          title="Preview voice"
        >
          <Icon name="speaker" />
        </button>
      </div>
      {chosen && isApproximateVoice(lang, chosen) && <p className="small muted">{opt.note ?? `${chosen.lang} voice used as an approximation.`}</p>}
      {chosen && !chosen.localService && <p className="small muted">This voice is provided online by your browser vendor: text is sent to their servers and it needs a connection.</p>}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function formatDuration(ms: number): string {
  const min = Math.round(ms / 60000);
  if (min < 1) return ms > 0 ? '<1 min' : '0 min';
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

export function timeAgo(t: number): string {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | undefined; error: Error | null; loading: boolean; reload: () => void } {
  const [state, setState] = useState<{ data: T | undefined; error: Error | null; loading: boolean }>({ data: undefined, error: null, loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    fn().then(
      (data) => alive && setState({ data, error: null, loading: false }),
      (error) => alive && setState({ data: undefined, error, loading: false }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...state, reload: () => setN((x) => x + 1) };
}
