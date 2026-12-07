export type SourceKind = 'paste' | 'txt' | 'md' | 'pdf' | 'docx' | 'epub' | 'csv' | 'audio';

/** A time interval in an imported audio file, in seconds. */
export interface AudioClip {
  start: number;
  end: number;
  /** Optional transcript or label typed by the learner (never generated automatically). */
  text?: string;
}

export interface ImitatioDoc {
  id: string;
  title: string;
  /**
   * Plain text. Lines starting with "# " start a new section (chapter).
   * Blank lines separate paragraphs. A paragraph of the form
   * "target || prompt" is a prompt/response pair (from CSV import).
   */
  text: string;
  /** BCP-47 tag of the practice language, e.g. "en-GB", "pt-BR", "la". */
  lang: string;
  /** Language of the prompt side of pairs (CSV), if any. */
  promptLang?: string;
  source: { kind: SourceKind; fileName?: string };
  /**
   * Audio documents only: learner-defined intervals of the imported recording.
   * The audio itself is stored separately (IndexedDB store "media").
   */
  clips?: AudioClip[];
  /** Audio documents only: metadata of the stored recording. */
  media?: { mime: string; size: number; durationSec?: number };
  /**
   * Optional translation shown alongside the practice text (bilingual reading).
   * Never spoken: audio is generated only for the practice language.
   * Added in v0.3; documents without it behave exactly as before.
   */
  translation?: DocTranslation;
  createdAt: number;
  updatedAt: number;
}

export interface DocTranslation {
  /** BCP-47 tag of the translation, e.g. "en-GB". */
  lang: string;
  /** Plain text with the same conventions as ImitatioDoc.text (# chapters, blank-line paragraphs). */
  text: string;
  source?: { kind: SourceKind; fileName?: string };
  /**
   * How the translation is cut into sentences: by punctuation (default), or one
   * sentence per line, for scripts that do not mark sentence ends (Thai, for example)
   * or translations laid out line by line.
   */
  split?: 'lines';
  /** Learner-corrected sentence alignment, if any. */
  alignment?: StoredAlignment;
}

/**
 * A corrected alignment. `key` identifies the sentence lists it was made for.
 * From 0.3, the sentence ids of both texts and the rows the learner confirmed are
 * kept too, so after an edit the rows whose sentences still exist are carried over
 * and only the changed part is aligned again (see remapAlignment).
 */
export interface StoredAlignment {
  key: string;
  beads: [number, number][];
  updatedAt: number;
  targetIds?: string[];
  refIds?: string[];
  /** Per row: the learner saved or confirmed this row. Missing: every row is confirmed. */
  checked?: boolean[];
}

export type SegmentLevel = 'phrase' | 'sentence' | 'paragraph';

export interface Segment {
  /** Stable key derived from the text (and occurrence), used for progress and recordings. */
  id: string;
  text: string;
  /** Optional prompt (translation / cue) spoken or shown before the target. */
  prompt?: string;
  section: number;
  paragraph: number;
  /**
   * Character offset of the segment in its normalised paragraph (text documents).
   * Not part of the id, so stored progress and recordings are unaffected.
   */
  offset?: number;
  /** For audio documents: the interval of the imported recording to play instead of synthesising text. */
  clip?: { start: number; end: number };
}

export interface Section {
  title: string;
  /** Paragraph strings, already normalised. */
  paragraphs: string[];
}

export type PracticeMode = 'listen' | 'repeat' | 'shadow';
export type WaitMode = 'fixed' | 'proportional' | 'manual';

export interface WaitSettings {
  mode: WaitMode;
  /** Used when mode = fixed. */
  fixedSeconds: number;
  /** Used when mode = proportional: wait = clamp(audio duration × multiplier + prepSeconds, min, max). */
  multiplier: number;
  /** Added to the adaptive pause to allow time to start speaking (seconds). */
  prepSeconds: number;
  minSeconds: number;
  maxSeconds: number;
}

export interface PracticeSettings {
  mode: PracticeMode;
  level: SegmentLevel;
  /** Speech rate, 0.5 – 1.5 (1 = voice default). */
  rate: number;
  /** How many times each segment is played (repeat & shadow modes). */
  repetitions: number;
  wait: WaitSettings;
  /** Pause after a segment is finished, before the next one starts (seconds). */
  gapSeconds: number;
  /** Shadowing: pause between repetitions (seconds). */
  shadowGapSeconds: number;
  /** Get-ready countdown before each play in shadowing mode (seconds). */
  leadInSeconds: number;
  autoAdvance: boolean;
  /** Short beep when it is the learner's turn to speak. */
  cues: boolean;
  /** Record the learner during the practice window (needs microphone permission). */
  record: boolean;
  /** For prompt/response pairs: speak the prompt before the target. */
  speakPrompt: boolean;
  /** Immersion: hide the text until revealed. */
  hideText: boolean;
}

export interface DocProgress {
  docId: string;
  level: SegmentLevel;
  /** Index of the current segment at that level. */
  index: number;
  /** Segment ids completed at least once (any level). */
  practiced: string[];
  mode: PracticeMode;
  updatedAt: number;
}

export interface RecordingEntry {
  key: string; // `${docId}:${segId}`
  docId: string;
  segId: string;
  blob: Blob;
  mime: string;
  durationMs: number;
  createdAt: number;
}

export interface DailyStats {
  date: string; // YYYY-MM-DD local
  /** Measured playback time of the model (synthetic voice or imported audio). */
  listenMs: number;
  /**
   * Speaking-practice opportunity: time of the learner's turns (repeat) and of
   * shadowed playback. An estimate of opportunity, not proof that the learner spoke.
   */
  speakMs: number;
  /** Segment completions (a segment practised twice counts twice). */
  segments: number;
  /** Number of model playbacks (added in data version 2; absent in older records). */
  plays?: number;
  /** Measured duration of microphone recordings (added in data version 2). */
  recordedMs?: number;
  /** Review ratings given (added in data version 2). */
  reviews?: number;
}

/** Learner's own judgement of a marked segment. Not an objective assessment. */
export type ReviewStatus = 'needs' | 'getting' | 'comfortable';

export interface ReviewItem {
  key: string; // `${docId}:${segId}`
  docId: string;
  segId: string;
  /** Copy of the segment text (so the item survives re-segmentation and edits). */
  text: string;
  prompt?: string;
  clip?: { start: number; end: number };
  lang: string;
  status: ReviewStatus;
  /** Index into the interval ladder (see core/review.ts). */
  step: number;
  /** Local calendar date (YYYY-MM-DD) on or after which the item is due. */
  due: string;
  createdAt: number;
  /** Local date of the last rating. */
  lastReviewed?: string;
  /** Number of distinct days on which the item was rated. */
  reviews: number;
  /** Schedule before the first rating of `lastReviewed`, so re-rating the same day replaces rather than compounds. */
  base?: { step: number; due: string; status: ReviewStatus };
}

/** Optional, quick self-report after a session (1–5). Learner perceptions, not validated measures. */
export interface SelfReport {
  confidence?: number;
  comfort?: number;
  difficulty?: number;
  satisfaction?: number;
  note?: string;
  at: number;
}

export interface SessionRecord {
  /** Random local identifier (not linked to any person). */
  id: string;
  docId: string;
  /** Epoch ms. */
  startedAt: number;
  endedAt: number;
  /** Local date the session started (YYYY-MM-DD). */
  date: string;
  /** Practice modes used during the session, in order of first use. */
  modes: PracticeMode[];
  /** Guided routine preset, if the session was a guided routine. */
  guided?: string;
  /** Review session (practising due marked segments). */
  review?: boolean;
  /** Time the engine was running (paused time excluded). Measured. */
  activeMs: number;
  /** Measured model playback time. */
  listenMs: number;
  /** Speaking opportunity (turns + shadowed playback). Estimate, see DailyStats.speakMs. */
  speakOpportunityMs: number;
  /** Measured recording duration. */
  recordedMs: number;
  plays: number;
  segmentsCompleted: number;
  reviewsRated: number;
  settings: {
    rate: number;
    level: SegmentLevel;
    repetitions: number;
    waitMode: WaitMode;
    multiplier: number;
    prepSeconds: number;
    minSeconds: number;
    maxSeconds: number;
    fixedSeconds: number;
    record: boolean;
    hideText: boolean;
  };
  appVersion: string;
  selfReport?: SelfReport;
}
