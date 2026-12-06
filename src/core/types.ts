export type SourceKind = 'paste' | 'txt' | 'md' | 'pdf' | 'docx' | 'epub' | 'csv';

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
  createdAt: number;
  updatedAt: number;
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
  /** Used when mode = proportional: wait = audio duration × multiplier, clamped. */
  multiplier: number;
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
  listenMs: number;
  speakMs: number;
  segments: number;
}
