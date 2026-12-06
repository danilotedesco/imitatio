import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PracticeEngine, realClock, type EngineState } from '../../core/practice';
import { parseSections, segmentSections } from '../../core/segment';
import type { DocProgress, ImitatioDoc, PracticeMode, Segment, SegmentLevel } from '../../core/types';
import { findLanguage } from '../../core/languages';
import { WebSpeechSpeaker } from '../../audio/webSpeech';
import { MicRecorder, playBlob, playCue, recordingSupported, unlockAudio } from '../../audio/recorder';
import { addStats, deleteRecording, getDoc, getProgress, getRecording, listDocs, saveProgress, saveRecording } from '../../storage/db';
import { getSettings, updatePractice, updateSettings, useSettings } from '../../settings';
import { Icon } from '../components/Icon';
import { VoiceSelect } from '../components/common';
import { PracticeSettingsPanel } from '../components/PracticeSettingsPanel';

const MODES: { id: PracticeMode; label: string; hint: string }[] = [
  { id: 'listen', label: 'Listen', hint: 'Continuous reading' },
  { id: 'repeat', label: 'Repeat', hint: 'Listen, then repeat in the pause' },
  { id: 'shadow', label: 'Shadow', hint: 'Speak along with the voice' },
];

function phaseLabel(st: EngineState, mode: PracticeMode): string {
  if (st.status === 'paused') return st.phase === 'await-next' ? 'Continue when ready' : 'Paused';
  if (st.status === 'idle') return 'Ready';
  switch (st.phase) {
    case 'prompt':
      return 'Prompt';
    case 'play':
      return mode === 'listen' ? 'Listening' : mode === 'shadow' ? 'Speak along' : 'Listen';
    case 'leadin':
      return 'Get ready';
    case 'wait':
      return 'Your turn — repeat';
    case 'gap':
      return mode === 'shadow' && st.rep < st.repetitions - 1 ? 'Again' : 'Next';
    case 'await-next':
      return 'Continue when ready';
    case 'finished':
      return 'Finished';
    default:
      return '';
  }
}

/** Map a position to the equivalent segment at another level (same section/paragraph). */
function mapIndex(from: Segment | undefined, to: Segment[]): number {
  if (!from) return 0;
  const i = to.findIndex((s) => s.section > from.section || (s.section === from.section && s.paragraph >= from.paragraph));
  if (i < 0) return Math.max(0, to.length - 1);
  // Prefer the segment containing the start of the previous one.
  const same = to.findIndex((s) => s.section === from.section && s.paragraph === from.paragraph && (s.text.includes(from.text.slice(0, 20)) || from.text.includes(s.text.slice(0, 20))));
  return same >= 0 ? same : i;
}

export function Practice({ id }: { id?: string }) {
  const settings = useSettings();
  const [doc, setDoc] = useState<ImitatioDoc | null | undefined>(undefined);
  const [progress, setProgress] = useState<DocProgress | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const targetId = id ?? getSettings().lastDocId ?? (await listDocs())[0]?.id;
      if (!targetId) return alive && setDoc(null);
      const [d, p] = await Promise.all([getDoc(targetId), getProgress(targetId)]);
      if (!alive) return;
      setDoc(d ?? null);
      setProgress(p ?? null);
      if (d) updateSettings({ lastDocId: d.id });
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  if (doc === undefined) return <div className="page" aria-busy="true" />;
  if (doc === null)
    return (
      <div className="page fade-in">
        <h1>Practice</h1>
        <div className="card stack" style={{ alignItems: 'flex-start' }}>
          <p>{id ? 'This document no longer exists.' : 'Add a text to your library to start practising.'}</p>
          <a className="btn btn-primary" href="#/import?tab=paste">
            <Icon name="plus" size={16} /> Add text
          </a>
        </div>
      </div>
    );
  return <PracticeSession doc={doc} initialProgress={progress} practice={settings.practice} />;
}

function PracticeSession({ doc, initialProgress, practice }: { doc: ImitatioDoc; initialProgress: DocProgress | null; practice: ReturnType<typeof getSettings>['practice'] }) {
  const sections = useMemo(() => parseSections(doc.text, doc.title), [doc.text, doc.title]);
  const segments = useMemo(() => segmentSections(sections, practice.level, doc.lang), [sections, practice.level, doc.lang]);
  const hasPrompts = useMemo(() => segments.some((s) => s.prompt), [segments]);
  const [practiced, setPracticed] = useState<Set<string>>(() => new Set(initialProgress?.practiced ?? []));
  const [state, setState] = useState<EngineState | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [recording, setRecording] = useState<{ blob: Blob; segId: string } | null>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const engineRef = useRef<PracticeEngine | null>(null);
  const recorderRef = useRef<MicRecorder | null>(null);
  const statsRef = useRef({ listenMs: 0, speakMs: 0, segments: 0 });
  const practicedRef = useRef(practiced);
  practicedRef.current = practiced;
  const prevSegments = useRef<Segment[]>(segments);

  const flushStats = useCallback(() => {
    const s = statsRef.current;
    if (s.listenMs || s.speakMs || s.segments) {
      statsRef.current = { listenMs: 0, speakMs: 0, segments: 0 };
      void addStats(s);
    }
  }, []);

  // Create the engine once per document.
  useEffect(() => {
    const startIndex = initialProgress && initialProgress.level === practice.level ? initialProgress.index : 0;
    const recorder = recordingSupported() ? new MicRecorder() : null;
    recorderRef.current = recorder;
    const engine = new PracticeEngine(
      segments,
      practice,
      { speaker: new WebSpeechSpeaker((lang) => getSettings().voices[lang]), clock: realClock, recorder, lang: doc.lang, promptLang: doc.promptLang },
      {
        state: setState,
        cue: playCue,
        listened: (ms) => (statsRef.current.listenMs += ms),
        spoke: (ms) => (statsRef.current.speakMs += ms),
        segmentComplete: (seg) => {
          statsRef.current.segments += 1;
          if (!practicedRef.current.has(seg.id)) setPracticed((p) => new Set(p).add(seg.id));
        },
        recorded: (seg, take) => {
          void saveRecording(doc.id, seg.id, take.blob, take.durationMs);
          setRecording({ blob: take.blob, segId: seg.id });
        },
      },
      startIndex,
    );
    engineRef.current = engine;
    setState(engine.state);
    const timer = setInterval(flushStats, 10000);
    return () => {
      clearInterval(timer);
      engine.destroy();
      recorder?.close();
      flushStats();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id]);

  // Re-segment when the unit changes, keeping the reading position.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || prevSegments.current === segments) return;
    const cur = prevSegments.current[engine.state.index];
    prevSegments.current = segments;
    engine.setSegments(segments, mapIndex(cur, segments));
  }, [segments]);

  // Apply settings changes that affect playback (hideText only affects the view).
  const engineSettingsKey = JSON.stringify({ ...practice, hideText: false });
  useEffect(() => {
    engineRef.current?.updateSettings(getSettings().practice);
  }, [engineSettingsKey]);

  const index = state?.index ?? 0;
  const current = segments[index];

  // Persist position and practised set.
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => {
      void saveProgress({ docId: doc.id, level: practice.level, index, practiced: [...practiced], mode: practice.mode, updatedAt: Date.now() });
    }, 300);
    return () => clearTimeout(t);
  }, [doc.id, index, practiced, practice.level, practice.mode, state]);

  // Load the learner's recording for the current segment.
  useEffect(() => {
    setRevealed(false);
    if (!current) return;
    let alive = true;
    getRecording(doc.id, current.id).then((r) => alive && setRecording(r ? { blob: r.blob, segId: r.segId } : null));
    return () => {
      alive = false;
    };
  }, [doc.id, current?.id]);

  // Keep the screen awake while running; offer lock-screen controls.
  const running = state?.status === 'running';
  useEffect(() => {
    if (!running || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock.request('screen').then((l) => (lock = l), () => undefined);
    return () => {
      void lock?.release();
    };
  }, [running]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: doc.title, artist: 'Imitatio' });
    const e = () => engineRef.current;
    const handlers: [MediaSessionAction, () => void][] = [
      ['play', () => e()?.play()],
      ['pause', () => e()?.pause()],
      ['nexttrack', () => e()?.next()],
      ['previoustrack', () => e()?.prev()],
    ];
    for (const [a, h] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(a, h);
      } catch {
        /* unsupported action */
      }
    }
    return () => {
      for (const [a] of handlers) {
        try {
          navigator.mediaSession.setActionHandler(a, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, [doc.title]);

  const play = () => {
    unlockAudio();
    engineRef.current?.toggle();
  };

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      if (t.closest('input, select, textarea, [contenteditable]') || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const e = engineRef.current;
      if (!e) return;
      if (ev.key === ' ' && !t.closest('button')) {
        ev.preventDefault();
        unlockAudio();
        e.toggle();
      } else if (ev.key === 'ArrowRight') e.next();
      else if (ev.key === 'ArrowLeft') e.prev();
      else if (ev.key === 'r' || ev.key === 'R') e.repeat();
      else if (ev.key === 'Enter' && !t.closest('button, a')) e.continue();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  async function toggleRecord(on: boolean) {
    setMicError(null);
    if (on) {
      if (!recorderRef.current) {
        setMicError('Recording is not supported in this browser.');
        return;
      }
      try {
        await recorderRef.current.open();
      } catch (e) {
        setMicError((e as Error).message);
        return;
      }
    } else recorderRef.current?.close();
    updatePractice({ record: on });
  }

  async function compare(which: 'original' | 'mine' | 'both') {
    if (!current) return;
    setCompareBusy(true);
    const ctrl = new AbortController();
    try {
      if (which !== 'mine') {
        await new WebSpeechSpeaker((l) => getSettings().voices[l]).speak(current.text, { lang: doc.lang, rate: practice.rate }, ctrl.signal);
      }
      if (which !== 'original' && recording) await playBlob(recording.blob, ctrl.signal);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMicError((e as Error).message);
    } finally {
      setCompareBusy(false);
    }
  }

  if (segments.length === 0) {
    return (
      <div className="page">
        <p className="notice">This document has no text to practise.</p>
        <a href={`#/doc/${doc.id}`}>Edit text</a>
      </div>
    );
  }

  const st = state;
  const mode = practice.mode;
  const awaiting = st && (st.phase === 'await-next' || (st.phase === 'wait' && st.phaseDurationMs === null)) && st.status !== 'idle';
  const hidden = practice.hideText && !revealed;
  const sectionIdx = current?.section ?? 0;
  const done = segments.filter((s) => practiced.has(s.id)).length;

  return (
    <div className="practice fade-in">
      <div className="practice-top">
        <a href="#/library" className="btn ghost icon-btn" aria-label="Back to library">
          <Icon name="back" />
        </a>
        <div className="title" title={doc.title}>
          {doc.title}
        </div>
        <button className="ghost" onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings} aria-controls="practice-settings">
          <Icon name="sliders" size={18} /> <span>Settings</span>
        </button>
      </div>

      <div className="row between">
        <div className="segmented" role="group" aria-label="Practice mode">
          {MODES.map((m) => (
            <button key={m.id} aria-pressed={mode === m.id} title={m.hint} onClick={() => updatePractice({ mode: m.id })}>
              {m.label}
            </button>
          ))}
        </div>
        {sections.length > 1 && (
          <select
            aria-label="Chapter"
            value={sectionIdx}
            style={{ width: 'auto', maxWidth: 260 }}
            onChange={(e) => {
              const i = segments.findIndex((s) => s.section === Number(e.target.value));
              if (i >= 0) engineRef.current?.goTo(i);
            }}
          >
            {sections.map((s, i) => (
              <option key={i} value={i}>
                {s.title || `Section ${i + 1}`}
              </option>
            ))}
          </select>
        )}
      </div>

      {showSettings && (
        <section id="practice-settings" className="card stack fade-in">
          <VoiceSelect lang={doc.lang} />
          {doc.promptLang && hasPrompts && <VoiceSelect lang={doc.promptLang} />}
          <hr className="divider" />
          <PracticeSettingsPanel s={practice} hasPrompts={hasPrompts} onRecordToggle={toggleRecord} micError={micError} />
        </section>
      )}

      {st?.error && (
        <p className="notice error" role="alert">
          {st.error}
        </p>
      )}
      {!showSettings && micError && <p className="notice error">{micError}</p>}

      {mode === 'listen' && hidden && (
        <button className="ghost" style={{ alignSelf: 'center' }} onClick={() => setRevealed(true)}>
          <Icon name="eye" size={16} /> Reveal text
        </button>
      )}
      {mode === 'listen' ? (
        <Reader sections={sections} segments={segments} index={index} hidden={hidden} onPick={(i) => engineRef.current?.goTo(i)} sectionIdx={sectionIdx} />
      ) : (
        <div className="stage" aria-live="polite">
          <div className="phase" data-phase={st?.status === 'running' ? st.phase : 'idle'}>
            <span className="dot" />
            {st ? phaseLabel(st, mode) : ''}
            {st && st.repetitions > 1 && st.status !== 'idle' && (st.phase === 'play' || st.phase === 'wait' || st.phase === 'leadin') && (
              <span className="muted">
                {' '}
                · {st.rep + 1}/{st.repetitions}
              </span>
            )}
          </div>
          {segments[index - 1] && !hidden && <p className="context">{segments[index - 1].text}</p>}
          <p className={`sentence ${hidden ? 'hidden-text' : ''}`} aria-hidden={hidden} data-testid="current-sentence">
            {current?.text}
          </p>
          {hidden && (
            <button className="ghost" onClick={() => setRevealed(true)}>
              <Icon name="eye" size={16} /> Reveal text
            </button>
          )}
          {current?.prompt && <p className="prompt-text">{current.prompt}</p>}
          <div className="countdown-slot">{st && <Countdown st={st} />}</div>
          <div className="row" style={{ justifyContent: 'center', minHeight: 40 }}>
            {st?.recording && <span className="rec">Recording</span>}
            {awaiting && (
              <button className="primary" onClick={() => engineRef.current?.continue()}>
                Continue <span className="small" style={{ opacity: 0.7 }}>(Enter)</span>
              </button>
            )}
            {st?.status === 'running' && st.phaseDurationMs !== null && (st.phase === 'wait' || st.phase === 'gap' || st.phase === 'leadin') && (
              <button className="ghost small" onClick={() => engineRef.current?.continue()}>
                <Icon name="skip" size={14} /> Skip pause
              </button>
            )}
          </div>
          {recording && recording.segId === current?.id && st?.status !== 'running' && (
            <div className="row" style={{ justifyContent: 'center' }} aria-label="Compare with your recording">
              <button disabled={compareBusy} onClick={() => compare('original')}>
                <Icon name="speaker" size={16} /> Original
              </button>
              <button disabled={compareBusy} onClick={() => compare('mine')}>
                <Icon name="mic" size={16} /> My recording
              </button>
              <button disabled={compareBusy} onClick={() => compare('both')}>
                Compare
              </button>
              <button
                className="ghost icon-btn"
                aria-label="Delete this recording"
                title="Delete this recording"
                onClick={async () => {
                  await deleteRecording(doc.id, recording.segId);
                  setRecording(null);
                }}
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="dock">
        <div className="controls">
          <label className="visually-hidden" htmlFor="rate">
            Speed
          </label>
          <select id="rate" value={practice.rate} onChange={(e) => updatePractice({ rate: Number(e.target.value) })} style={{ width: 'auto', borderRadius: 999 }} aria-label="Speaking speed">
            {[0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.2, 1.3, 1.5].map((r) => (
              <option key={r} value={r}>
                {r}×
              </option>
            ))}
            {![0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.2, 1.3, 1.5].includes(practice.rate) && <option value={practice.rate}>{practice.rate}×</option>}
          </select>
          <button className="icon-btn ghost" onClick={() => engineRef.current?.prev()} aria-label="Previous segment" title="Previous (←)">
            <Icon name="prev" />
          </button>
          <button className="primary main-btn" onClick={play} aria-label={running ? 'Pause' : 'Play'} title="Play / pause (Space)" data-testid="play">
            <Icon name={running ? 'pause' : 'play'} size={26} />
          </button>
          <button className="icon-btn ghost" onClick={() => engineRef.current?.next()} aria-label="Next segment" title="Next (→)">
            <Icon name="next" />
          </button>
          <button className="icon-btn ghost" onClick={() => engineRef.current?.repeat()} aria-label="Repeat segment" title="Repeat (R)">
            <Icon name="repeat" />
          </button>
        </div>
        <div className="position">
          <span data-testid="position">
            {index + 1} / {segments.length}
          </span>
          <input type="range" min={0} max={segments.length - 1} value={index} onChange={(e) => engineRef.current?.goTo(Number(e.target.value))} aria-label="Position in document" />
          <span title="Segments practised at least once">{Math.round((done / segments.length) * 100)}% practised</span>
        </div>
        <div className="small muted" style={{ textAlign: 'center' }}>
          {findLanguage(doc.lang).label} · {practice.level}s{practice.mode === 'repeat' ? ` · pause ${practice.wait.mode === 'proportional' ? `${practice.wait.multiplier}× audio` : practice.wait.mode === 'fixed' ? `${practice.wait.fixedSeconds}s` : 'manual'}` : ''}
          {practice.record && practice.mode !== 'listen' ? ' · recording on' : ''}
        </div>
      </div>
    </div>
  );
}

function Countdown({ st }: { st: EngineState }) {
  const [now, setNow] = useState(() => performance.now());
  const timed = st.phaseDurationMs !== null && (st.phase === 'wait' || st.phase === 'gap' || st.phase === 'leadin');
  const active = timed && st.status === 'running';
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, st.phaseStartedAt]);
  if (!timed || (st.status !== 'running' && st.pausedRemainingMs === null)) return null;
  const total = st.phaseDurationMs ?? 1;
  const remaining = st.status === 'running' ? Math.max(0, total - (now - st.phaseStartedAt)) : (st.pausedRemainingMs ?? 0);
  const r = 40;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? remaining / total : 0;
  return (
    <div className="countdown" role="timer" aria-label={`${Math.ceil(remaining / 1000)} seconds`} data-testid="countdown">
      <svg viewBox="0 0 92 92" width="92" height="92">
        <circle className="track" cx="46" cy="46" r={r} fill="none" strokeWidth="5" />
        <circle className="ring" cx="46" cy="46" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="num">{Math.ceil(remaining / 1000)}</span>
    </div>
  );
}

function Reader({ sections, segments, index, hidden, onPick, sectionIdx }: { sections: ReturnType<typeof parseSections>; segments: Segment[]; index: number; hidden: boolean; onPick: (i: number) => void; sectionIdx: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector('.seg.current');
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [index]);
  const bySection = segments.map((s, i) => ({ s, i })).filter(({ s }) => s.section === sectionIdx);
  const paragraphs = new Map<number, { s: Segment; i: number }[]>();
  for (const x of bySection) paragraphs.set(x.s.paragraph, [...(paragraphs.get(x.s.paragraph) ?? []), x]);
  return (
    <div className={`reader ${hidden ? 'sentence hidden-text' : ''}`} ref={ref} style={hidden ? { maxWidth: '40em', fontSize: undefined } : undefined}>
      {sections[sectionIdx]?.title && <h2>{sections[sectionIdx].title}</h2>}
      {[...paragraphs.entries()].map(([p, segs]) => (
        <p key={p}>
          {segs.map(({ s, i }) => (
            <span key={s.id}>
              <span
                className={`seg ${i === index ? 'current' : ''}`}
                role="button"
                tabIndex={0}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => onPick(i)}
                onKeyDown={(e) => e.key === 'Enter' && onPick(i)}
              >
                {s.text}
              </span>{' '}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

export type { SegmentLevel };
