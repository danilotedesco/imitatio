import { useEffect, useState } from 'react';
import { LANGUAGES, baseLang, findLanguage } from '../../core/languages';
import { isApproximateVoice, isOtherAccent, loadVoices, onVoicesChanged, previewVoice, PREVIEW_TEXT, speechSupported, voicesFor } from '../../audio/webSpeech';
import { STATUS_LABEL } from '../../core/review';
import type { ReviewStatus, SelfReport } from '../../core/types';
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
                {v.name} ({v.lang}){isOtherAccent(lang, v) ? ' · other accent' : ''}{v.localService ? '' : ' · online'}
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
      {chosen && isOtherAccent(lang, chosen) && (
        <p className="notice warn small" data-testid="accent-note">
          No {opt.label} voice is installed. This voice ({chosen.lang}) speaks the same language with a different regional accent.
        </p>
      )}
      {chosen && !chosen.localService && (
        <p className="small muted">
          The browser reports this as an online voice: the text you practise is sent to the browser or system vendor’s speech service and a connection is needed. Choose a voice without “online” to keep text on this device.
        </p>
      )}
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

/** Learner's own judgement of a segment. Not an assessment of pronunciation. */
export function MarkControl({ status, onChange, compact = false }: { status: ReviewStatus | null; onChange: (s: ReviewStatus | null) => void; compact?: boolean }) {
  const opts: ReviewStatus[] = ['needs', 'getting', 'comfortable'];
  return (
    <div className="mark-control" role="group" aria-label="How does this segment feel?">
      {!compact && <span className="small muted">How does this feel?</span>}
      <div className="segmented small-seg">
        {opts.map((o) => (
          <button key={o} type="button" aria-pressed={status === o} data-status={o} onClick={() => onChange(status === o ? null : o)} title={status === o ? 'Press again to unmark' : undefined}>
            {STATUS_LABEL[o]}
          </button>
        ))}
      </div>
    </div>
  );
}

const SCALE_ITEMS: { key: keyof Omit<SelfReport, 'at' | 'note'>; label: string; low: string; high: string }[] = [
  { key: 'confidence', label: 'Confidence speaking', low: 'not at all', high: 'very' },
  { key: 'comfort', label: 'Comfort with the pronunciation', low: 'not at all', high: 'very' },
  { key: 'difficulty', label: 'Difficulty reproducing the speech', low: 'very easy', high: 'very hard' },
  { key: 'satisfaction', label: 'Satisfaction with this session', low: 'not at all', high: 'very' },
];

/** Optional quick reflection (1–5). Perceptions only; not a validated questionnaire. */
export function ReflectionForm({ onSave, onSkip }: { onSave: (r: SelfReport) => void; onSkip: () => void }) {
  const [r, setR] = useState<Partial<SelfReport>>({});
  return (
    <form
      className="card stack reflection"
      aria-labelledby="reflect-h"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...r, at: Date.now() });
      }}
    >
      <h3 id="reflect-h">How did this session feel? <span className="small muted">(optional)</span></h3>
      {SCALE_ITEMS.map((it) => (
        <fieldset key={it.key} className="scale">
          <legend className="small">{it.label}</legend>
          <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
            <span className="small muted scale-end">{it.low}</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} className="scale-btn" aria-pressed={r[it.key] === n} aria-label={`${it.label}: ${n} of 5`} onClick={() => setR({ ...r, [it.key]: r[it.key] === n ? undefined : n })}>
                {n}
              </button>
            ))}
            <span className="small muted scale-end">{it.high}</span>
          </div>
        </fieldset>
      ))}
      <p className="small muted">Your answers stay on this device. They describe how practice felt to you; they are not a measure of your level.</p>
      <div className="row">
        <button type="submit" className="primary">
          Save
        </button>
        <button type="button" className="ghost" onClick={onSkip}>
          Skip
        </button>
      </div>
    </form>
  );
}
