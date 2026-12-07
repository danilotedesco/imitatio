import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PracticeEngine, realClock, type EngineState, type Speaker } from '../../core/practice';
import { hash, mapPosition, parseSections, positionOf, segmentSections, type TextPosition } from '../../core/segment';
import { buildBilingual, rowStatuses, translationByParagraph, translationFor, type BilingualMap, type SegmentTranslation } from '../../core/align';
import { clipSegments } from '../../core/clips';
import type { DocProgress, ImitatioDoc, PracticeMode, PracticeSettings, ReviewItem, ReviewStatus, Section, Segment, SegmentLevel, SelfReport } from '../../core/types';
import { findLanguage, textDirection } from '../../core/languages';
import { activeStages, normalisePlan, STAGE_INFO, stageSettings, type GuidedPlan, type GuidedStage } from '../../core/guided';
import { isDue, reviewSegments, sortForReview } from '../../core/review';
import { SessionTracker } from '../../core/session';
import { resolveVoice, WebSpeechSpeaker } from '../../audio/webSpeech';
import { ClipSpeaker } from '../../audio/clipSpeaker';
import { MicRecorder, playBlob, playCue, recordingSupported, unlockAudio } from '../../audio/recorder';
import { addStats, deleteRecording, getDoc, getMedia, getProgress, getRecording, getSession, listDocs, listReview, localDate, newId, saveProgress, saveRecording, saveSession } from '../../storage/db';
import { setMark } from '../../storage/marks';
import { getSettings, updatePractice, updateSettings, useSettings } from '../../settings';
import { Icon } from '../components/Icon';
import { MarkControl, ReflectionForm, VoiceSelect } from '../components/common';
import { PracticeSettingsPanel } from '../components/PracticeSettingsPanel';
import { GuidedSetup } from '../components/GuidedSetup';

const MODES: { id: PracticeMode; label: string; hint: string }[] = [
  { id: 'listen', label: 'Listen', hint: 'Listen continuously and follow the highlighted text.' },
  { id: 'repeat', label: 'Repeat', hint: 'Hear a segment, then repeat it aloud during the pause.' },
  { id: 'shadow', label: 'Shadow', hint: 'Speak along with the voice while it plays, a little behind it.' },
];

function phaseLabel(st: EngineState, mode: PracticeMode): string {
  if (st.status === 'paused') return st.phase === 'await-next' ? 'Continue when ready' : 'Paused';
  if (st.status === 'idle') return 'Ready';
  if (st.status === 'finished') return 'Finished';
  switch (st.phase) {
    case 'prompt':
      return 'Prompt';
    case 'play':
      return mode === 'listen' ? 'Listening' : mode === 'shadow' ? 'Speak along now' : 'Listen to the model';
    case 'leadin':
      return 'Get ready to speak along';
    case 'wait':
      return 'Your turn — repeat aloud';
    case 'gap':
      return mode === 'shadow' && st.rep < st.repetitions - 1 ? 'Again' : 'Next';
    case 'await-next':
      return 'Continue when ready';
    default:
      return '';
  }
}

/** Map a position to the equivalent segment in another list (other level, routine passage or review list). */
function mapIndex(from: Segment | undefined, to: Segment[]): number {
  if (!from) return 0;
  const byId = to.findIndex((s) => s.id === from.id);
  if (byId >= 0) return byId;
  if (from.offset !== undefined) return mapPosition(positionOf(from), to);
  const i = to.findIndex((s) => s.section > from.section || (s.section === from.section && s.paragraph >= from.paragraph));
  return i < 0 ? Math.max(0, to.length - 1) : i;
}

const LEVELS: { id: SegmentLevel; label: string }[] = [
  { id: 'phrase', label: 'Phrases' },
  { id: 'sentence', label: 'Sentences' },
  { id: 'paragraph', label: 'Paragraphs' },
];

interface Loaded {
  doc: ImitatioDoc;
  progress: DocProgress | null;
  media: Blob | null;
  review: ReviewItem[];
}

/** Shown when IndexedDB refuses a recording (full storage, or Safari private browsing, which cannot store audio). */
const RECORDING_NOT_SAVED = 'This recording could not be saved on this device (storage may be full, or the browser is in private mode). You can still listen to it until you leave this page.';

export function Practice({ id, review = false }: { id?: string; review?: boolean }) {
  const settings = useSettings();
  const [data, setData] = useState<Loaded | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const targetId = id ?? getSettings().lastDocId ?? (await listDocs())[0]?.id;
      if (!targetId) return alive && setData(null);
      const [d, p, items] = await Promise.all([getDoc(targetId), getProgress(targetId), listReview(targetId)]);
      if (!alive) return;
      if (!d) return setData(null);
      let media: Blob | null = null;
      if (d.source.kind === 'audio') media = (await getMedia(d.id))?.blob ?? null;
      if (!alive) return;
      setData({ doc: d, progress: p ?? null, media, review: items });
      updateSettings({ lastDocId: d.id });
    })().catch((e) => alive && setLoadError(`Your library could not be opened: ${(e as Error).message}`));
    return () => {
      alive = false;
    };
  }, [id]);

  if (loadError) return <div className="page"><p className="notice error" role="alert">{loadError}</p></div>;
  if (data === undefined) return <div className="page" aria-busy="true" />;
  if (data === null)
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
  if (data.doc.source.kind === 'audio' && !data.media)
    return (
      <div className="page">
        <p className="notice error" role="alert">The audio file of this document is missing from this device (a backup without audio does not contain it). Restore a complete backup, or import the file again.</p>
      </div>
    );
  if (data.doc.source.kind === 'audio' && clipSegments(data.doc).length === 0)
    return (
      <div className="page stack">
        <h1>{data.doc.title}</h1>
        <p className="notice">Mark the segments of the recording first: listen and tap “Split here” at the end of each phrase or sentence.</p>
        <a className="btn btn-primary" href={`#/audio/${data.doc.id}`} style={{ alignSelf: 'flex-start' }}>
          Open the audio editor
        </a>
      </div>
    );
  return <PracticeSession data={data} practice={settings.practice} review={review} />;
}

interface GuidedRun {
  plan: GuidedPlan;
  stages: GuidedStage[];
  stageIdx: number;
  passage: Segment[];
  /** Index in the full segment list to return to when the routine ends. */
  returnIndex: number;
  /** The engine stage finished; waiting for the learner to go on. */
  stageDone: boolean;
  passageKey: string;
}

function PracticeSession({ data, practice, review }: { data: Loaded; practice: PracticeSettings; review: boolean }) {
  const { doc, progress: initialProgress, media } = data;
  const settings = useSettings();
  const isAudio = doc.source.kind === 'audio';
  const sections: Section[] = useMemo(
    () => (isAudio ? [{ title: doc.title, paragraphs: clipSegments(doc).map((s) => s.text) }] : parseSections(doc.text, doc.title)),
    [doc, isAudio],
  );
  const allSegments = useMemo(() => (isAudio ? clipSegments(doc) : segmentSections(sections, practice.level, doc.lang)), [isAudio, doc, sections, practice.level]);
  const hasPrompts = useMemo(() => allSegments.some((s) => s.prompt), [allSegments]);

  // ----- bilingual reading (optional translation; never spoken) -----
  const bilingual = useMemo(() => (isAudio ? null : buildBilingual(doc)), [doc, isAudio]);
  /** Segments of every level by id, to place review items (which keep only id and text) in the text. */
  const segById = useMemo(() => {
    if (!bilingual || !review) return null;
    const m = new Map<string, Segment>();
    for (const lv of ['phrase', 'sentence', 'paragraph'] as const) for (const sg of segmentSections(sections, lv, doc.lang)) if (!m.has(sg.id)) m.set(sg.id, sg);
    return m;
  }, [bilingual, review, sections, doc.lang]);

  // ----- review queue (marked segments) -----
  const [marks, setMarks] = useState<Map<string, ReviewItem>>(() => new Map(data.review.map((r) => [r.segId, r])));
  const today = localDate();
  const [reviewList] = useState<Segment[]>(() => reviewSegments(sortForReview(data.review.filter((r) => isDue(r, today)), today)));

  // ----- guided routine -----
  const [guidedSetup, setGuidedSetup] = useState(false);
  const [guided, setGuided] = useState<GuidedRun | null>(null);
  const stage = guided ? guided.stages[guided.stageIdx] : null;
  const engineStage = !!stage && STAGE_INFO[stage.id].engine;

  const segments = guided ? guided.passage : review ? reviewList : allSegments;
  const effective: PracticeSettings = useMemo(() => {
    if (guided && stage && engineStage) return stageSettings(stage, guided.plan, practice);
    if (review) return { ...practice, autoAdvance: false };
    return practice;
  }, [guided, stage, engineStage, practice, review]);

  const [practiced, setPracticed] = useState<Set<string>>(() => new Set(initialProgress?.practiced ?? []));
  const [state, setState] = useState<EngineState | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [trRevealed, setTrRevealed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [recording, setRecording] = useState<{ blob: Blob; segId: string } | null>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const [reflectFor, setReflectFor] = useState<string | null>(null);
  const [lastSessionId, setLastSessionId] = useState<string | null>(null);
  const [liveMsg, setLiveMsg] = useState('');
  const engineRef = useRef<PracticeEngine | null>(null);
  const speakerRef = useRef<Speaker | null>(null);
  const clipRef = useRef<ClipSpeaker | null>(null);
  const recorderRef = useRef<MicRecorder | null>(null);
  const compareCtl = useRef<AbortController | null>(null);
  const statsRef = useRef({ listenMs: 0, speakMs: 0, segments: 0, plays: 0, recordedMs: 0 });
  const trackerRef = useRef<SessionTracker | null>(null);
  const effectiveRef = useRef(effective);
  effectiveRef.current = effective;
  const practicedRef = useRef(practiced);
  practicedRef.current = practiced;
  const prevSegments = useRef<Segment[]>(segments);
  // Text and translation are shown or hidden independently. While the text is hidden
  // (immersion), the translation follows its own remembered choice, hidden until chosen.
  const textHidden = effective.hideText;
  const trPref = textHidden ? settings.immersionTranslation ?? false : settings.showTranslation;
  const showTr = !!bilingual && (trPref || (textHidden && trRevealed));
  const hasTranslationRef = useRef(false);
  const toggleTranslationRef = useRef<() => void>(() => {});
  hasTranslationRef.current = !!bilingual;

  const newTracker = useCallback(
    () =>
      new SessionTracker({ id: newId(), docId: doc.id, startedAt: Date.now(), date: localDate(), appVersion: __APP_VERSION__, review }, () => performance.now()),
    [doc.id, review],
  );

  const flushStats = useCallback(() => {
    const s = statsRef.current;
    if (s.listenMs || s.speakMs || s.segments || s.plays || s.recordedMs) {
      statsRef.current = { listenMs: 0, speakMs: 0, segments: 0, plays: 0, recordedMs: 0 };
      void addStats(s);
    }
  }, []);

  /** Save the current session (if it had any activity) and start a new one. Returns the saved id. */
  const endSession = useCallback((): string | null => {
    const t = trackerRef.current;
    if (!t) return null;
    const rec = t.finish(Date.now());
    trackerRef.current = newTracker();
    flushStats();
    if (rec) {
      void saveSession(rec);
      return rec.id;
    }
    return null;
  }, [flushStats, newTracker]);

  // Create the engine once per document.
  useEffect(() => {
    let startIndex = 0;
    if (!review && initialProgress) {
      if (initialProgress.level === practice.level || isAudio) startIndex = initialProgress.index;
      else {
        // Saved at another level (for example before switching units on another device): keep the same place in the text.
        const old = segmentSections(sections, initialProgress.level, doc.lang)[initialProgress.index];
        startIndex = old ? mapPosition(positionOf(old), segments) : 0;
      }
    }
    const recorder = recordingSupported() ? new MicRecorder() : null;
    recorderRef.current = recorder;
    let speaker: Speaker;
    if (isAudio && media) {
      const clip = new ClipSpeaker(media);
      clipRef.current = clip;
      speaker = clip;
    } else speaker = new WebSpeechSpeaker((lang) => getSettings().voices[lang]);
    speakerRef.current = speaker;
    trackerRef.current = newTracker();
    const engine = new PracticeEngine(
      segments,
      effectiveRef.current,
      { speaker, clock: realClock, recorder, lang: doc.lang, promptLang: doc.promptLang },
      {
        state: (s) => {
          setState(s);
          trackerRef.current?.status(s.status, effectiveRef.current);
        },
        cue: playCue,
        listened: (ms) => {
          statsRef.current.listenMs += ms;
          trackerRef.current?.listened(ms);
        },
        played: () => {
          statsRef.current.plays += 1;
          trackerRef.current?.played();
        },
        spoke: (ms) => {
          statsRef.current.speakMs += ms;
          trackerRef.current?.spoke(ms);
        },
        segmentComplete: (seg) => {
          statsRef.current.segments += 1;
          trackerRef.current?.segmentCompleted();
          if (!practicedRef.current.has(seg.id)) setPracticed((p) => new Set(p).add(seg.id));
        },
        recorded: (seg, take) => {
          statsRef.current.recordedMs += take.durationMs;
          trackerRef.current?.recorded(take.durationMs);
          saveRecording(doc.id, seg.id, take.blob, take.durationMs).catch(() => setNotice(RECORDING_NOT_SAVED));
          setRecording({ blob: take.blob, segId: seg.id });
        },
      },
      startIndex,
    );
    engineRef.current = engine;
    setState(engine.state);
    const timer = setInterval(flushStats, 10000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushStats();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      compareCtl.current?.abort();
      engine.destroy();
      recorder?.close();
      clipRef.current?.dispose();
      clipRef.current = null;
      const rec = trackerRef.current?.finish(Date.now());
      if (rec) void saveSession(rec);
      trackerRef.current = null;
      flushStats();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id]);

  // Re-segment when the unit, routine or review list changes, keeping the reading position.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || prevSegments.current === segments) return;
    const from = prevSegments.current;
    const cur = from[engine.state.index];
    const wasRunning = engine.state.status === 'running';
    prevSegments.current = segments;
    let index: number;
    let levelSwitch = false;
    if (guided && from !== guided.passage && segments === guided.passage) index = 0;
    else if (!guided && from !== allSegments && segments === allSegments && returnIndexRef.current !== null) {
      index = returnIndexRef.current;
      returnIndexRef.current = null;
    } else if (cur && cur.offset !== undefined && !guided && !review) {
      // Unit change (phrases / sentences / paragraphs). Remember the exact place, so that
      // phrase → paragraph → phrase comes back to the same phrase rather than the paragraph start.
      const a = anchorRef.current;
      const pos = a && a.segId === cur.id ? a.pos : positionOf(cur);
      index = mapPosition(pos, segments);
      anchorRef.current = segments[index] ? { segId: segments[index].id, pos } : null;
      levelSwitch = true;
    } else index = mapIndex(cur, segments);
    engine.setSegments(segments, index);
    if (levelSwitch) {
      // Give the (now idle) engine the new unit at once, so the settings effect does not restart the segment again.
      engine.updateSettings(effectiveRef.current);
      // A unit change while playing carries on from the same place instead of stopping.
      if (wasRunning && !pendingPlay.current) engine.play();
    }
    if (pendingPlay.current) {
      pendingPlay.current = false;
      engine.updateSettings(effectiveRef.current);
      engine.play();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segments]);

  // Apply settings changes that affect playback (hideText only affects the view).
  const pendingPlay = useRef(false);
  const returnIndexRef = useRef<number | null>(null);
  const anchorRef = useRef<{ segId: string; pos: TextPosition } | null>(null);
  const engineSettingsKey = JSON.stringify({ ...effective, hideText: false });
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    // Skip when the engine already has these settings (avoids restarting a segment that just started).
    if (JSON.stringify({ ...engine.currentSettings, hideText: false }) !== engineSettingsKey) engine.updateSettings(effectiveRef.current);
    if (pendingPlay.current) {
      pendingPlay.current = false;
      engine.play();
    }
  }, [engineSettingsKey]);

  const index = state?.index ?? 0;
  const current = segments[index];

  // Persist position and practised set (normal practice only: positions refer to the full text).
  useEffect(() => {
    if (!state || guided || review) return;
    const t = setTimeout(() => {
      void saveProgress({ docId: doc.id, level: practice.level, index, practiced: [...practiced], mode: practice.mode, updatedAt: Date.now() });
    }, 300);
    return () => clearTimeout(t);
  }, [doc.id, index, practiced, practice.level, practice.mode, state, guided, review]);

  // Load the learner's recording for the current segment.
  useEffect(() => {
    setRevealed(false);
    setTrRevealed(false);
    if (!current) return;
    let alive = true;
    getRecording(doc.id, current.id).then((r) => alive && setRecording(r ? { blob: r.blob, segId: r.segId } : null));
    return () => {
      alive = false;
    };
  }, [doc.id, current?.id]);

  // Guided: an engine stage that reaches the end waits for the learner.
  const finished = state?.status === 'finished';
  useEffect(() => {
    if (finished && guided && engineStage && !guided.stageDone) setGuided({ ...guided, stageDone: true });
  }, [finished, guided, engineStage]);

  // When practice reaches the end, close the session; optionally offer a reflection.
  useEffect(() => {
    if (!finished || guided) return;
    const id = endSession();
    if (id) {
      setLastSessionId(id);
      if (getSettings().askReflection) setReflectFor(id);
    }
  }, [finished, guided, endSession]);

  // Keep the screen awake while running; offer lock-screen controls.
  const running = state?.status === 'running';
  useEffect(() => {
    if (!running || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let released = false;
    navigator.wakeLock.request('screen').then(
      (l) => (released ? void l.release() : (lock = l)),
      () => undefined,
    );
    return () => {
      released = true;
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

  // Timed practice is unreliable in the background (throttled timers; iOS stops speech): pause.
  useEffect(() => {
    const onVis = () => {
      const e = engineRef.current;
      if (document.visibilityState !== 'hidden' || !e || e.state.status !== 'running') return;
      if (!getSettings().autoPauseHidden || effectiveRef.current.mode === 'listen') return;
      e.pause();
      setNotice('Paused because Imitatio went to the background. Press play to continue.');
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Short screen-reader announcements on phase changes (not every countdown tick).
  const mode = effective.mode;
  useEffect(() => {
    if (!state) return;
    let msg = '';
    if (state.status === 'paused') msg = 'Paused.';
    else if (state.status === 'finished') msg = 'Finished.';
    else if (state.status === 'running') {
      if (state.phase === 'wait') msg = state.phaseDurationMs !== null ? `Your turn. ${Math.ceil(state.phaseDurationMs / 1000)} seconds.` : 'Your turn. Continue when ready.';
      else if (state.phase === 'leadin') msg = 'Get ready.';
      else if (state.phase === 'play' && mode === 'shadow') msg = 'Speak along now.';
      else if (state.phase === 'await-next') msg = 'Continue when ready.';
    }
    if (msg) setLiveMsg(msg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.status, state?.phase, state?.index, state?.rep]);
  useEffect(() => {
    if (state?.recording) setLiveMsg('Recording.');
  }, [state?.recording]);

  const play = () => {
    unlockAudio();
    clipRef.current?.unlock();
    compareCtl.current?.abort();
    setNotice(null);
    engineRef.current?.toggle();
  };

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      if (t.closest('input, select, textarea, [contenteditable]') || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const e = engineRef.current;
      if (!e) return;
      if (ev.key === ' ' && !t.closest('button, [role="button"]')) {
        ev.preventDefault();
        unlockAudio();
        clipRef.current?.unlock();
        e.toggle();
      } else if (ev.key === 'ArrowRight') e.next();
      else if (ev.key === 'ArrowLeft') e.prev();
      else if (ev.key === 'r' || ev.key === 'R') e.repeat();
      else if (ev.key === '+' || ev.key === '=') e.extend(5000);
      else if ((ev.key === 't' || ev.key === 'T') && hasTranslationRef.current) toggleTranslationRef.current();
      else if (ev.key === 'Enter' && !t.closest('button, a, [role="button"]')) e.continue();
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
        // Ask for permission now (on the learner's action), then release the microphone
        // until practice actually runs.
        await recorderRef.current.checkPermission();
      } catch (e) {
        setMicError((e as Error).message);
        return;
      }
    } else recorderRef.current?.close();
    updatePractice({ record: on });
  }

  async function playModel(list: Segment[], signal: AbortSignal) {
    const sp = speakerRef.current;
    if (!sp) return;
    for (const seg of list) {
      if (signal.aborted) return;
      await sp.speak(seg.text, { lang: doc.lang, rate: effective.rate, clip: seg.clip }, signal);
    }
  }

  async function compare(which: 'original' | 'mine' | 'both', list: Segment[], blob: Blob | null) {
    compareCtl.current?.abort();
    const ctrl = new AbortController();
    compareCtl.current = ctrl;
    setCompareBusy(true);
    clipRef.current?.unlock();
    try {
      if (which !== 'mine') await playModel(list, ctrl.signal);
      if (which !== 'original' && blob && !ctrl.signal.aborted) await playBlob(blob, ctrl.signal);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMicError((e as Error).message);
    } finally {
      if (compareCtl.current === ctrl) {
        compareCtl.current = null;
        setCompareBusy(false);
      }
    }
  }

  function stopCompare() {
    compareCtl.current?.abort();
    speakerRef.current?.cancel();
    compareCtl.current = null;
    setCompareBusy(false);
  }

  async function mark(seg: Segment, status: ReviewStatus | null) {
    const wasMarked = marks.get(seg.id);
    const item = await setMark(doc.id, seg, doc.lang, status);
    if (wasMarked && status && wasMarked.lastReviewed !== localDate()) trackerRef.current?.reviewRated();
    setMarks((m) => {
      const n = new Map(m);
      if (item) n.set(seg.id, item);
      else n.delete(seg.id);
      return n;
    });
  }

  // ----- guided controls -----
  function startGuided(planIn: GuidedPlan) {
    const plan = normalisePlan(planIn);
    const stages = activeStages(plan);
    if (stages.length === 0) return;
    const engine = engineRef.current;
    const at = current ?? allSegments[0];
    if (!engine || !at) return;
    const scope = isAudio ? 'section' : plan.scope;
    const passage = allSegments.filter((s) => s.section === at.section && (scope === 'section' || s.paragraph === at.paragraph));
    endSession();
    trackerRef.current?.setGuided(plan.preset);
    unlockAudio();
    clipRef.current?.unlock();
    setGuidedSetup(false);
    pendingPlay.current = STAGE_INFO[stages[0].id].engine;
    setGuided({ plan, stages, stageIdx: 0, passage, returnIndex: allSegments.indexOf(at), stageDone: false, passageKey: `passage-${hash(passage.map((p) => p.id).join('|'))}` });
  }

  function goStage(i: number) {
    if (!guided) return;
    if (i >= guided.stages.length) {
      setGuided({ ...guided, stageIdx: guided.stages.length - 1, stageDone: true });
      return;
    }
    const next = guided.stages[i];
    unlockAudio();
    clipRef.current?.unlock();
    compareCtl.current?.abort();
    const engine = engineRef.current;
    engine?.stop();
    engine?.setSegments(guided.passage, 0);
    if (STAGE_INFO[next.id].engine) {
      const sameSettings = stage && JSON.stringify({ ...stageSettings(next, guided.plan, practice), hideText: false }) === engineSettingsKey;
      if (sameSettings) engine?.play();
      else pendingPlay.current = true;
    }
    setGuided({ ...guided, stageIdx: i, stageDone: false });
  }

  function endGuided() {
    if (!guided) return;
    compareCtl.current?.abort();
    engineRef.current?.stop();
    returnIndexRef.current = guided.returnIndex;
    const id = endSession();
    if (id) setLastSessionId(id);
    setGuided(null);
  }

  function setMode(m: PracticeMode) {
    if (guided) endGuided();
    setGuidedSetup(false);
    updatePractice({ mode: m });
  }

  function setRate(r: number) {
    if (guided && stage && engineStage) {
      const plan = { ...guided.plan, preset: 'custom' as const, stages: guided.plan.stages.map((s) => (s.id === stage.id ? { ...s, rate: r } : s)) };
      setGuided({ ...guided, plan, stages: guided.stages.map((s) => (s.id === stage.id ? { ...s, rate: r } : s)) });
    } else updatePractice({ rate: r });
  }

  // ----- unit (phrases / sentences / paragraphs) -----
  const [pendingLevel, setPendingLevel] = useState<SegmentLevel | null>(null);
  const [manualRecording, setManualRecording] = useState(false);
  const engineRecording = !!state?.recording;
  function setLevel(lv: SegmentLevel) {
    if (lv === practice.level) {
      setPendingLevel(null);
      return;
    }
    // Never cut a recording short: an automatic recording finishes first, then the unit changes.
    if (engineRecording) setPendingLevel(lv);
    else updatePractice({ level: lv });
  }
  useEffect(() => {
    if (pendingLevel && !engineRecording) {
      setPendingLevel(null);
      if (pendingLevel !== getSettings().practice.level) updatePractice({ level: pendingLevel });
    }
  }, [pendingLevel, engineRecording]);

  // On short phones the sentence, its translation and the countdown may not all fit
  // above the control dock: when the learner's turn starts, scroll just enough to show
  // the countdown (it is otherwise hidden behind the dock).
  const countdownRef = useRef<HTMLDivElement>(null);
  const turnKey = state?.status === 'running' && (state.phase === 'wait' || state.phase === 'leadin') ? `${state.index}:${state.phase}` : null;
  useEffect(() => {
    if (!turnKey) return;
    const el = countdownRef.current;
    const dock = document.querySelector('.dock');
    if (!el || !dock) return;
    const over = el.getBoundingClientRect().bottom - dock.getBoundingClientRect().top + 8;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (over > 0) window.scrollBy({ top: over, behavior: reduce ? 'auto' : 'smooth' });
  }, [turnKey]);

  function toggleTranslation() {
    setTrRevealed(false);
    if (textHidden) updateSettings({ immersionTranslation: !showTr });
    else updateSettings((s) => ({ showTranslation: !s.showTranslation }));
  }
  toggleTranslationRef.current = toggleTranslation;

  function toggleText() {
    setRevealed(false);
    updatePractice({ hideText: !practice.hideText });
  }

  async function saveReflection(r: SelfReport) {
    const id = reflectFor;
    setReflectFor(null);
    if (!id) return;
    const s = await getSession(id);
    if (s) await saveSession({ ...s, selfReport: r });
    setNotice('Reflection saved. Thank you.');
  }

  if (segments.length === 0) {
    return (
      <div className="page stack">
        {review ? (
          <>
            <h1>Review</h1>
            <p className="notice">Nothing from this document is due for review today.</p>
            <a href="#/review">Back to the review queue</a>
          </>
        ) : (
          <>
            <p className="notice">This document has no text to practise.</p>
            <a href={`#/doc/${doc.id}`}>Edit text</a>
          </>
        )}
      </div>
    );
  }

  const st = state;
  const awaiting =
    !!st &&
    ((st.status === 'running' && (st.phase === 'await-next' || (st.phase === 'wait' && st.phaseDurationMs === null))) ||
      (st.status === 'paused' && (st.phase === 'await-next' || st.phase === 'wait' || st.phase === 'gap' || st.phase === 'leadin')));
  const hidden = effective.hideText && !revealed;
  /** Immersion with the translation hidden: offer a one-segment peek at the translation. */
  const peekTr = !!bilingual && textHidden && !showTr && !review;
  const sectionIdx = current?.section ?? 0;
  const done = segments.filter((s) => practiced.has(s.id)).length;
  const timedRunning = st?.status === 'running' && st.phaseDurationMs !== null && (st.phase === 'wait' || st.phase === 'gap' || st.phase === 'leadin');
  const nonEngineStage = !!stage && !engineStage;
  const rates = [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.2, 1.3, 1.5];
  const curMark = current ? marks.get(current.id)?.status ?? null : null;
  const placed = current && segById ? segById.get(current.id) ?? null : current;
  const curTr: SegmentTranslation | null = showTr && bilingual && placed && placed.offset !== undefined ? translationFor(bilingual, placed) : null;
  const levelLocked = !!guided || manualRecording;
  const voice = isAudio ? null : resolveVoice(doc.lang, settings.voices[doc.lang]);

  return (
    <div className="practice fade-in">
      <div className="visually-hidden" aria-live="polite" aria-atomic="true" data-testid="live">
        {liveMsg}
      </div>
      <div className="practice-top">
        <a href={review ? '#/review' : '#/library'} className="btn ghost icon-btn" aria-label={review ? 'Back to review queue' : 'Back to library'}>
          <Icon name="back" />
        </a>
        <div className="title" title={doc.title}>
          {review && <span className="badge">Review</span>} {doc.title}
        </div>
        <button className="ghost" onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings} aria-controls="practice-settings">
          <Icon name="sliders" size={18} /> <span>Settings</span>
        </button>
      </div>

      <div className="row between">
        <div className="segmented" role="group" aria-label="Practice mode">
          {MODES.map((m) => (
            <button key={m.id} aria-pressed={!guided && !guidedSetup && practice.mode === m.id} title={m.hint} onClick={() => setMode(m.id)}>
              {m.label}
            </button>
          ))}
          {!review && (
            <button aria-pressed={!!guided || guidedSetup} title="A step-by-step routine over one passage" onClick={() => (guided ? undefined : setGuidedSetup((v) => !v))}>
              Guided
            </button>
          )}
        </div>
        {sections.length > 1 && !guided && !review && (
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
      {!guidedSetup && (
        <div className="row between practice-tools">
          {!isAudio && !review ? (
            <div className="segmented level-control" role="radiogroup" aria-label="Practice unit">
              {LEVELS.map((l) => {
                const selected = (pendingLevel ?? practice.level) === l.id;
                return (
                  <button
                    key={l.id}
                    role="radio"
                    aria-checked={selected}
                    aria-pressed={selected}
                    disabled={levelLocked && !selected}
                    title={guided ? 'The guided routine keeps its units until it ends' : manualRecording ? 'Available when the recording ends' : undefined}
                    onClick={() => setLevel(l.id)}
                    data-testid={`level-${l.id}`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span />
          )}
          <div className="row view-toggles" role="group" aria-label="Show on screen">
            <button
              className={`view-toggle text-toggle ${textHidden ? '' : 'on'}`}
              aria-pressed={!textHidden}
              onClick={toggleText}
              disabled={!!guided}
              title={guided ? 'The guided routine shows or hides the text for each step' : textHidden ? 'Show the practice text' : 'Hide the practice text (immersion)'}
              aria-label={textHidden ? 'Show text' : 'Hide text'}
              data-testid="toggle-text"
            >
              <Icon name="text" size={17} /> <span className="tr-label">Text</span>
            </button>
            {bilingual && (
              <button className={`view-toggle tr-toggle ${showTr ? 'on' : ''}`} aria-pressed={showTr} onClick={toggleTranslation} title={`${showTr ? 'Hide' : 'Show'} the translation (T)`} aria-label={showTr ? 'Hide translation' : 'Show translation'} data-testid="toggle-translation">
                <Icon name="translate" size={17} /> <span className="tr-label">Translation</span>
              </button>
            )}
          </div>
        </div>
      )}
      {pendingLevel && (
        <p className="small muted" role="status">
          Switching to {LEVELS.find((l) => l.id === pendingLevel)!.label.toLowerCase()} when this recording ends.
        </p>
      )}
      {!guided && !guidedSetup && (
        <p className="small muted mode-hint">
          {MODES.find((m) => m.id === practice.mode)?.hint} <a href="#/about">About the methods</a>
          {review && ' · Rate each segment, then continue.'}
        </p>
      )}

      {guidedSetup && !guided && <GuidedSetup plan={settings.guided} isAudio={isAudio} onChange={(p) => updateSettings({ guided: p })} onStart={() => startGuided(settings.guided)} onCancel={() => setGuidedSetup(false)} />}

      {guided && stage && (
        <section className="card guided-bar stack" aria-label="Guided routine">
          <div className="row between">
            <strong>
              Step {guided.stageIdx + 1} of {guided.stages.length}: {STAGE_INFO[stage.id].title}
            </strong>
            <span className="row">
              {guided.stageIdx < guided.stages.length - 1 && (
                <button className="ghost small" onClick={() => goStage(guided.stageIdx + 1)}>
                  Skip step
                </button>
              )}
              <button className="ghost small" onClick={endGuided}>
                End routine
              </button>
            </span>
          </div>
          <p className="small muted">{STAGE_INFO[stage.id].hint}</p>
          <ol className="stage-dots" aria-hidden="true">
            {guided.stages.map((s, i) => (
              <li key={s.id} className={i < guided.stageIdx ? 'done' : i === guided.stageIdx ? 'now' : ''} title={STAGE_INFO[s.id].title} />
            ))}
          </ol>
          {guided.stageDone && (
            <div className="row" role="status">
              {guided.stageIdx < guided.stages.length - 1 ? (
                <>
                  <span>Step complete.</span>
                  <button className="primary" onClick={() => goStage(guided.stageIdx + 1)}>
                    Next: {STAGE_INFO[guided.stages[guided.stageIdx + 1].id].title}
                  </button>
                  {engineStage && <button onClick={() => goStage(guided.stageIdx)}>Do this step again</button>}
                </>
              ) : (
                <>
                  <span>Routine complete.</span>
                  <button className="primary" onClick={() => goStage(0)}>
                    Start the routine again
                  </button>
                  <button onClick={endGuided}>Finish</button>
                </>
              )}
            </div>
          )}
        </section>
      )}

      {showSettings && (
        <section id="practice-settings" className="card stack fade-in">
          {!isAudio && <VoiceSelect lang={doc.lang} />}
          {!isAudio && doc.promptLang && hasPrompts && <VoiceSelect lang={doc.promptLang} />}
          {isAudio && <p className="small muted">This document uses your imported recording. <a href={`#/audio/${doc.id}`}>Edit segments</a></p>}
          <hr className="divider" />
          {guided && <p className="small muted">The guided routine sets the mode, speed and text visibility for each step. Other settings below still apply.</p>}
          <PracticeSettingsPanel s={practice} hasPrompts={hasPrompts} onRecordToggle={toggleRecord} micError={micError} onLevel={setLevel} />
        </section>
      )}

      {st?.error && (
        <p className="notice error" role="alert">
          {st.error}
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {!showSettings && micError && <p className="notice error">{micError}</p>}

      {reflectFor && <ReflectionForm onSave={saveReflection} onSkip={() => setReflectFor(null)} />}

      {nonEngineStage && guided && stage ? (
        <GuidedPanel
          stageId={stage.id}
          passage={guided.passage}
          docId={doc.id}
          passageKey={guided.passageKey}
          translation={showTr && bilingual ? bilingual : null}
          marks={marks}
          onMark={mark}
          compare={(which, blob) => compare(which, guided.passage, blob)}
          stopCompare={stopCompare}
          compareBusy={compareBusy}
          onRecorded={(ms) => {
            statsRef.current.recordedMs += ms;
            trackerRef.current?.recorded(ms);
          }}
          onDone={() => setGuided({ ...guided, stageDone: true })}
        />
      ) : mode === 'listen' ? (
        <>
          {(hidden || peekTr) && (
            <div className="row reveal-row">
              {hidden && (
                <button className="ghost" onClick={() => setRevealed(true)}>
                  <Icon name="eye" size={16} /> Reveal text
                </button>
              )}
              {peekTr && (
                <button className="ghost" onClick={() => setTrRevealed(true)} data-testid="reveal-translation">
                  <Icon name="translate" size={16} /> Reveal translation
                </button>
              )}
            </div>
          )}
          <Reader
            sections={sections}
            segments={segments}
            index={index}
            hidden={hidden}
            onPick={(i) => engineRef.current?.goTo(i)}
            sectionIdx={guided || review ? -1 : sectionIdx}
            marks={marks}
            bilingual={showTr && !review ? bilingual : null}
            currentTr={curTr}
            lang={doc.lang}
            layout={settings.translationLayout}
          />
          {review && curTr && <TranslationLine tr={curTr} map={bilingual!} docId={doc.id} />}
          {current && !hidden && (
            <div className="row" style={{ justifyContent: 'center' }}>
              <MarkControl status={curMark} onChange={(s) => void mark(current, s)} />
            </div>
          )}
        </>
      ) : (
        <div className="stage" data-phase={st?.status === 'running' ? st.phase : st?.status === 'paused' ? 'paused' : 'idle'} data-mode={mode} data-recording={st?.recording ? 'true' : undefined}>
          <div className="phase" data-phase={st?.status === 'running' ? st.phase : st?.status === 'paused' ? 'paused' : 'idle'}>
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
          <div className={`stage-pair ${curTr && settings.translationLayout === 'side' ? 'side' : ''}`}>
            <div className="stage-main">
              <p className={`sentence ${hidden ? 'hidden-text' : ''}`} aria-hidden={hidden} data-testid="current-sentence" lang={doc.lang}>
                {current?.text}
              </p>
              {(hidden || peekTr) && (
                <div className="row reveal-row">
                  {hidden && (
                    <button className="ghost" onClick={() => setRevealed(true)}>
                      <Icon name="eye" size={16} /> Reveal text
                    </button>
                  )}
                  {peekTr && (
                    <button className="ghost" onClick={() => setTrRevealed(true)} data-testid="reveal-translation">
                      <Icon name="translate" size={16} /> Reveal translation
                    </button>
                  )}
                </div>
              )}
              {current?.prompt && <p className="prompt-text">{current.prompt}</p>}
            </div>
            {curTr && <TranslationLine tr={curTr} map={bilingual!} docId={doc.id} />}
          </div>
          <div className="countdown-slot" ref={countdownRef}>
            {st && <Countdown st={st} />}
          </div>
          <div className="row" style={{ justifyContent: 'center', minHeight: 40 }}>
            {st?.recording && (
              <span className="rec" role="status">
                Recording
              </span>
            )}
            {awaiting && (
              <button className="primary" onClick={() => engineRef.current?.continue()}>
                Continue <span className="small" style={{ opacity: 0.7 }}>(Enter)</span>
              </button>
            )}
            {timedRunning && (st.phase === 'wait' || st.phase === 'leadin') && (
              <button className="ghost small" onClick={() => engineRef.current?.extend(5000)} title="More time (+)">
                <Icon name="plusTime" size={14} /> +5 s
              </button>
            )}
            {timedRunning && (
              <button className="ghost small" onClick={() => engineRef.current?.continue()}>
                <Icon name="skip" size={14} /> Skip pause
              </button>
            )}
          </div>
          {current && st?.status !== 'running' && (
            <SegmentTools
              key={current.id}
              docId={doc.id}
              segment={current}
              recording={recording && recording.segId === current.id ? recording.blob : null}
              compareBusy={compareBusy}
              compare={(which) => compare(which, [current], recording && recording.segId === current.id ? recording.blob : null)}
              stopCompare={stopCompare}
              onRecorded={(blob, ms) => {
                statsRef.current.recordedMs += ms;
                trackerRef.current?.recorded(ms);
                setRecording({ blob, segId: current.id });
              }}
              onDeleted={() => setRecording(null)}
              onError={setMicError}
              onRecordingChange={setManualRecording}
            />
          )}
          {current && <MarkControl status={curMark} onChange={(s) => void mark(current, s)} compact={false} />}
        </div>
      )}

      {finished && !guided && !reflectFor && (
        <div className="card flat row between" role="status">
          <span>{review ? 'You went through all due segments.' : 'You reached the end.'}</span>
          <span className="row">
            <button onClick={play}>Start again</button>
            {lastSessionId && !getSettings().askReflection && (
              <button className="ghost" onClick={() => setReflectFor(lastSessionId)}>
                Add a reflection
              </button>
            )}
            {review && <a className="btn" href="#/review">Review queue</a>}
          </span>
        </div>
      )}

      {!nonEngineStage && (
        <div className="dock">
          <div className="controls">
            <label className="visually-hidden" htmlFor="rate">
              Speed
            </label>
            <select id="rate" value={effective.rate} onChange={(e) => setRate(Number(e.target.value))} style={{ width: 'auto', borderRadius: 999 }} aria-label="Speaking speed">
              {rates.map((r) => (
                <option key={r} value={r}>
                  {r}×
                </option>
              ))}
              {!rates.includes(effective.rate) && <option value={effective.rate}>{effective.rate}×</option>}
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
            {findLanguage(doc.lang).label}
            {voice ? ` · ${voice.name}${voice.localService ? '' : ' (online)'}` : isAudio ? ' · your recording' : ''} · {isAudio ? 'clips' : `${practice.level}s`}
            {mode === 'repeat' ? ` · pause ${effective.wait.mode === 'proportional' ? `${effective.wait.multiplier}× audio + ${effective.wait.prepSeconds}s` : effective.wait.mode === 'fixed' ? `${effective.wait.fixedSeconds}s` : 'manual'}` : ''}
            {effective.record && mode !== 'listen' ? ' · recording on' : ''}
          </div>
        </div>
      )}
    </div>
  );
}

/** Per-segment tools when practice is not running: compare, record another attempt, delete. */
function SegmentTools({ docId, segment, recording, compare, stopCompare, compareBusy, onRecorded, onDeleted, onError, onRecordingChange }: {
  docId: string;
  segment: Segment;
  recording: Blob | null;
  compare: (which: 'original' | 'mine' | 'both') => void;
  stopCompare: () => void;
  compareBusy: boolean;
  onRecorded: (blob: Blob, ms: number) => void;
  onDeleted: () => void;
  onError: (m: string) => void;
  onRecordingChange?: (active: boolean) => void;
}) {
  return (
    <div className="stack segment-tools" style={{ alignItems: 'center', gap: 8 }}>
      <div className="row" style={{ justifyContent: 'center' }} role="group" aria-label="Compare with your recording">
        {recording && (
          <>
            <button disabled={compareBusy} onClick={() => compare('original')}>
              <Icon name="speaker" size={16} /> Model
            </button>
            <button disabled={compareBusy} onClick={() => compare('mine')} aria-label="My recording">
              <Icon name="mic" size={16} /> Mine
            </button>
            <button disabled={compareBusy} onClick={() => compare('both')} title="Model, then your recording">
              Both
            </button>
            {compareBusy && (
              <button className="ghost" onClick={stopCompare} aria-label="Stop playback">
                <Icon name="stop" size={14} /> Stop
              </button>
            )}
          </>
        )}
        {recordingSupported() && (
          <RecordButton
            label={recording ? 'Record again' : 'Record attempt'}
            onError={onError}
            onActiveChange={onRecordingChange}
            onDone={async (take) => {
              onRecorded(take.blob, take.durationMs);
              await saveRecording(docId, segment.id, take.blob, take.durationMs).catch(() => onError(RECORDING_NOT_SAVED));
            }}
          />
        )}
        {recording && (
          <button
            className="ghost icon-btn"
            aria-label="Delete this recording"
            title="Discard this recording"
            onClick={async () => {
              await deleteRecording(docId, segment.id);
              onDeleted();
            }}
          >
            <Icon name="trash" size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Press to record, press again to stop. The microphone is opened on press and released on stop. */
export function RecordButton({ label, onDone, onError, onActiveChange, maxMs = 5 * 60 * 1000 }: { label: string; onDone: (take: { blob: Blob; durationMs: number }) => void | Promise<void>; onError: (m: string) => void; onActiveChange?: (active: boolean) => void; maxMs?: number }) {
  const rec = useRef<MicRecorder | null>(null);
  const [state, setState] = useState<'idle' | 'starting' | 'recording'>('idle');
  const activeCb = useRef(onActiveChange);
  activeCb.current = onActiveChange;
  useEffect(() => {
    activeCb.current?.(state !== 'idle');
  }, [state]);
  useEffect(() => () => activeCb.current?.(false), []);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => () => rec.current?.close(), []);
  useEffect(() => {
    if (state !== 'recording') return;
    const t0 = performance.now();
    const iv = setInterval(() => {
      const ms = performance.now() - t0;
      setElapsed(ms);
      if (ms > maxMs) void stop();
    }, 250);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  async function start() {
    rec.current ??= new MicRecorder();
    setState('starting');
    try {
      await rec.current.start();
      setElapsed(0);
      setState('recording');
    } catch (e) {
      rec.current.close();
      setState('idle');
      onError((e as Error).message);
    }
  }
  async function stop() {
    const r = rec.current;
    if (!r) return;
    const take = await r.stop();
    r.close();
    setState('idle');
    if (take) await onDone(take);
  }
  return state === 'recording' ? (
    <button className="rec-btn active" onClick={stop} aria-label="Stop recording">
      <span className="rec" role="status">Recording {Math.floor(elapsed / 1000)} s</span> <Icon name="stop" size={14} /> Stop
    </button>
  ) : (
    <button className="rec-btn" onClick={start} disabled={state === 'starting'}>
      <Icon name="mic" size={16} /> {label}
    </button>
  );
}

function GuidedPanel({ stageId, passage, docId, passageKey, translation, marks, onMark, compare, stopCompare, compareBusy, onRecorded, onDone }: {
  stageId: GuidedStage['id'];
  passage: Segment[];
  docId: string;
  passageKey: string;
  translation: BilingualMap | null;
  marks: Map<string, ReviewItem>;
  onMark: (seg: Segment, s: ReviewStatus | null) => Promise<void>;
  compare: (which: 'original' | 'mine' | 'both', blob: Blob | null) => void;
  stopCompare: () => void;
  compareBusy: boolean;
  onRecorded: (ms: number) => void;
  onDone: () => void;
}) {
  const [take, setTake] = useState<Blob | null>(null);
  const [takeSaved, setTakeSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getRecording(docId, passageKey).then((r) => {
      if (!alive) return;
      setTake(r?.blob ?? null);
      setTakeSaved(!!r);
    });
    return () => {
      alive = false;
    };
  }, [docId, passageKey, stageId]);
  return (
    <section className="card stack guided-panel">
      {error && <p className="notice error">{error}</p>}
      {stageId === 'record' && (
        <>
          <div className="reader passage">{passage.map((s) => s.text).join(' ')}</div>
          {translation && <PassageTranslation map={translation} passage={passage} />}
          {recordingSupported() ? (
            <div className="row">
              <RecordButton
                label={take ? 'Record again' : 'Start recording'}
                onError={setError}
                onDone={async (t) => {
                  onRecorded(t.durationMs);
                  setTake(t.blob);
                  const saved = await saveRecording(docId, passageKey, t.blob, t.durationMs).then(() => true, () => false);
                  setTakeSaved(saved);
                  if (!saved) setError(RECORDING_NOT_SAVED);
                  onDone();
                }}
              />
              {take && takeSaved && <span className="small muted">Your recording is saved on this device.</span>}
            </div>
          ) : (
            <p className="notice warn">Recording is not supported in this browser. Read the passage aloud, then continue.</p>
          )}
          <p className="small muted">Headphones are not needed for this step: the model does not play while you record.</p>
          {!take && (
            <button className="ghost" style={{ alignSelf: 'flex-start' }} onClick={onDone}>
              Continue without recording
            </button>
          )}
        </>
      )}
      {stageId === 'compare' && (
        <>
          {!take && <p className="small muted">You have no recording of this passage yet. You can still listen to the model.</p>}
          <div className="row" role="group" aria-label="Compare the model with your recording">
            <button disabled={compareBusy} onClick={() => compare('original', null)}>
              <Icon name="speaker" size={16} /> Model
            </button>
            <button disabled={compareBusy || !take} onClick={() => compare('mine', take)}>
              <Icon name="mic" size={16} /> My recording
            </button>
            <button disabled={compareBusy || !take} onClick={() => compare('both', take)}>
              Both, one after the other
            </button>
            {compareBusy && (
              <button className="ghost" onClick={stopCompare}>
                <Icon name="stop" size={14} /> Stop
              </button>
            )}
          </div>
          <p className="small muted">Listen for differences in rhythm, pauses, stress, intonation and particular sounds. Imitatio does not score your pronunciation.</p>
          <button className="primary" style={{ alignSelf: 'flex-start' }} onClick={onDone}>
            Done listening
          </button>
        </>
      )}
      {stageId === 'mark' && (
        <>
          <ul className="mark-list">
            {passage.map((s) => (
              <li key={s.id}>
                <span className="serif">{s.text}</span>
                <MarkControl compact status={marks.get(s.id)?.status ?? null} onChange={(st) => void onMark(s, st)} />
              </li>
            ))}
          </ul>
          <p className="small muted">Marked segments appear in Review on the days they are due. These marks are your own judgement, not a test result.</p>
          <button className="primary" style={{ alignSelf: 'flex-start' }} onClick={onDone}>
            Done
          </button>
        </>
      )}
    </section>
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
  }, [active, st.phaseStartedAt, st.phaseDurationMs]);
  if (!timed || (st.status !== 'running' && st.pausedRemainingMs === null)) return null;
  const total = st.phaseDurationMs ?? 1;
  const remaining = st.status === 'running' ? Math.max(0, total - (now - st.phaseStartedAt)) : (st.pausedRemainingMs ?? 0);
  const r = 40;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? remaining / total : 0;
  const secs = Math.ceil(remaining / 1000);
  return (
    <div className="countdown" role="timer" aria-label={`${secs} seconds left`} data-testid="countdown">
      <svg viewBox="0 0 92 92" width="92" height="92" aria-hidden="true">
        <circle className="track" cx="46" cy="46" r={r} fill="none" strokeWidth="5" />
        <circle className="ring" cx="46" cy="46" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="num">{secs}</span>
    </div>
  );
}

/** The translation aligned with the current segment, in the translation's own language. */
/**
 * The translation aligned with the current segment, in the translation's own language.
 * Rows the method is unsure of are labelled "Approximate match"; only rows the learner
 * confirmed, or plausible one-to-one rows, are shown without a label.
 */
function TranslationLine({ tr, map, docId }: { tr: SegmentTranslation; map: BilingualMap; docId: string }) {
  const check = (
    <a href={`#/align/${docId}`} className="tr-check">
      Check alignment
    </a>
  );
  if (!tr.text)
    return (
      <p className="translation-line empty small" data-status="unmatched">
        No translation is aligned with this part. {check}
      </p>
    );
  const dir = textDirection(map.lang);
  return (
    <div className={`translation-line ${tr.text.length > 160 ? 'long' : ''}`} data-testid="translation" data-status={tr.status}>
      <span className="visually-hidden">Translation{tr.status === 'approximate' ? ' (approximate match)' : ''}: </span>
      <p lang={map.lang} dir={dir}>
        {tr.text}
      </p>
      {(tr.wider || tr.status === 'approximate') && (
        <span className="tr-note">
          {tr.wider && (tr.rows.length === 1 && map.rows[tr.rows[0]].t1 - map.rows[tr.rows[0]].t0 > 1 ? 'Translation of a longer passage' : 'Translation of the whole sentence')}
          {tr.wider && tr.status === 'approximate' && ' · '}
          {tr.status === 'approximate' && (
            <>
              <span className="tr-approx" aria-hidden="true">
                Approximate match
              </span>{' '}
              · {check}
            </>
          )}
        </span>
      )}
    </div>
  );
}

function PassageTranslation({ map, passage }: { map: BilingualMap; passage: Segment[] }) {
  const ref = new Set<number>();
  for (const s of passage) if (s.offset !== undefined) for (const k of translationFor(map, s).ref) ref.add(k);
  if (ref.size === 0) return null;
  return (
    <div className="translation-line passage-tr" lang={map.lang} dir={textDirection(map.lang)}>
      <span className="visually-hidden">Translation: </span>
      <p>{[...ref].sort((a, b) => a - b).map((k) => map.ref[k].text).join(' ')}</p>
    </div>
  );
}

function Reader({ sections, segments, index, hidden, onPick, sectionIdx, marks, bilingual, currentTr, lang, layout }: {
  lang: string;
  layout: 'side' | 'stacked';
  sections: Section[];
  segments: Segment[];
  index: number;
  hidden: boolean;
  onPick: (i: number) => void;
  sectionIdx: number;
  marks: Map<string, ReviewItem>;
  bilingual: BilingualMap | null;
  currentTr: SegmentTranslation | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector('.seg.current');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [index]);
  // sectionIdx −1: show all given segments (guided passage or review list).
  const shown = segments.map((s, i) => ({ s, i })).filter(({ s }) => sectionIdx < 0 || s.section === sectionIdx);
  const paragraphs = new Map<string, { s: Segment; i: number }[]>();
  for (const x of shown) {
    const k = `${x.s.section}:${x.s.paragraph}`;
    paragraphs.set(k, [...(paragraphs.get(k) ?? []), x]);
  }
  const byPara = useMemo(() => (bilingual ? translationByParagraph(bilingual) : null), [bilingual]);
  /** Translation sentences in rows the method is unsure of. */
  const unsure = useMemo(() => {
    const out = new Set<number>();
    if (!bilingual) return out;
    const st = rowStatuses(bilingual);
    bilingual.rows.forEach((row, i) => {
      if (st[i] === 'approximate' || st[i] === 'unmatched') for (let k = row.r0; k < row.r1; k++) out.add(k);
    });
    return out;
  }, [bilingual]);
  const hot = new Set(currentTr?.ref ?? []);
  const pickRef = (k: number) => {
    if (!bilingual) return;
    // Jump to the first practice segment aligned with this translation sentence.
    const row = bilingual.rows.findIndex((r) => k >= r.r0 && k < r.r1);
    const t = bilingual.rows.slice(row).find((r) => r.t1 > r.t0);
    if (!t) return;
    const target = bilingual.target[t.t0];
    const i = mapPosition(positionOf(target), segments);
    if (i >= 0) onPick(i);
  };
  const para = (p: string, segs: { s: Segment; i: number }[], hide = false) => (
    <p key={p} className={hide ? 'hidden-text' : undefined} aria-hidden={hide || undefined}>
      {segs.map(({ s, i }) => (
        <span key={s.id}>
          <span
            className={`seg ${i === index ? 'current' : ''} ${marks.has(s.id) ? `marked marked-${marks.get(s.id)!.status}` : ''}`}
            role="button"
            tabIndex={hidden ? -1 : 0}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => onPick(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(i);
              }
            }}
          >
            {s.text}
          </span>{' '}
        </span>
      ))}
    </p>
  );
  return (
    // With a translation shown, only the practice text is hidden (reverse translation).
    <div className={`reader ${hidden && !byPara ? 'hidden-text' : ''} ${byPara ? `bilingual ${layout}` : ''}`} ref={ref} aria-hidden={(hidden && !byPara) || undefined} lang={lang}>
      {sectionIdx >= 0 && sections[sectionIdx]?.title && <h2>{sections[sectionIdx].title}</h2>}
      {[...paragraphs.entries()].map(([p, segs]) =>
        byPara ? (
          <div className="bi-row" key={p}>
            {para(p, segs, hidden)}
            <p className="bi-ref" lang={bilingual!.lang} dir={textDirection(bilingual!.lang)} data-testid="reader-translation">
              <span className="visually-hidden">Translation: </span>
              {(byPara.get(p) ?? []).map((k) => (
                <span key={k}>
                  <span className={`ref-sent ${hot.has(k) ? 'current' : ''} ${unsure.has(k) ? 'unsure' : ''}`} title={unsure.has(k) ? 'Approximate match' : undefined} onClick={() => pickRef(k)}>
                    {bilingual!.ref[k].text}
                  </span>{' '}
                </span>
              ))}
            </p>
          </div>
        ) : (
          para(p, segs)
        ),
      )}
    </div>
  );
}

export type { SegmentLevel };
