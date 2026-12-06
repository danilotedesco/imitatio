import type { DailyStats, ReviewItem, SessionRecord } from './types';

/**
 * Optional, user-initiated export of practice activity for personal records or
 * a research study the learner chose to join. See docs/DATA_DICTIONARY.md.
 *
 * Deliberately excluded: document titles and text, segment text, audio,
 * recordings, voice names, and anything identifying the person or device.
 * Document ids are random identifiers generated on this device.
 */
export const RESEARCH_SCHEMA_VERSION = 1;

export const SESSION_COLUMNS = [
  'session_id',
  'doc_id',
  'doc_lang',
  'date',
  'started_at',
  'ended_at',
  'active_s',
  'modes',
  'guided_preset',
  'review_session',
  'listen_s',
  'speak_opportunity_s',
  'recorded_s',
  'plays',
  'segments_completed',
  'reviews_rated',
  'rate',
  'unit',
  'repetitions',
  'pause_mode',
  'pause_multiplier',
  'pause_prep_s',
  'pause_min_s',
  'pause_max_s',
  'pause_fixed_s',
  'recording_on',
  'text_hidden',
  'self_confidence',
  'self_comfort',
  'self_difficulty',
  'self_satisfaction',
  'app_version',
] as const;

const sec = (ms: number) => Math.round((ms / 1000) * 10) / 10;

export function sessionRow(s: SessionRecord, docLang: string | undefined): Record<(typeof SESSION_COLUMNS)[number], string | number | boolean | ''> {
  return {
    session_id: s.id,
    doc_id: s.docId,
    doc_lang: docLang ?? '',
    date: s.date,
    started_at: new Date(s.startedAt).toISOString(),
    ended_at: new Date(s.endedAt).toISOString(),
    active_s: sec(s.activeMs),
    modes: s.modes.join('+'),
    guided_preset: s.guided ?? '',
    review_session: !!s.review,
    listen_s: sec(s.listenMs),
    speak_opportunity_s: sec(s.speakOpportunityMs),
    recorded_s: sec(s.recordedMs),
    plays: s.plays,
    segments_completed: s.segmentsCompleted,
    reviews_rated: s.reviewsRated,
    rate: s.settings.rate,
    unit: s.settings.level,
    repetitions: s.settings.repetitions,
    pause_mode: s.settings.waitMode,
    pause_multiplier: s.settings.multiplier,
    pause_prep_s: s.settings.prepSeconds,
    pause_min_s: s.settings.minSeconds,
    pause_max_s: s.settings.maxSeconds,
    pause_fixed_s: s.settings.fixedSeconds,
    recording_on: s.settings.record,
    text_hidden: s.settings.hideText,
    self_confidence: s.selfReport?.confidence ?? '',
    self_comfort: s.selfReport?.comfort ?? '',
    self_difficulty: s.selfReport?.difficulty ?? '',
    self_satisfaction: s.selfReport?.satisfaction ?? '',
    app_version: s.appVersion,
  };
}

/** RFC 4180 CSV field. Also neutralises spreadsheet formula injection (=, +, -, @ at the start). */
export function csvField(v: string | number | boolean | ''): string {
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function sessionsCsv(sessions: SessionRecord[], docLangs: Map<string, string>): string {
  const lines = [SESSION_COLUMNS.join(',')];
  for (const s of [...sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    const row = sessionRow(s, docLangs.get(s.docId));
    lines.push(SESSION_COLUMNS.map((c) => csvField(row[c])).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

export interface ResearchExport {
  schema: 'imitatio-activity';
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  note: string;
  sessions: ReturnType<typeof sessionRow>[];
  daily: Required<DailyStats>[];
  reviewItems: { doc_id: string; segment_id: string; lang: string; status: string; step: number; due: string; last_reviewed: string; days_rated: number }[];
}

export function buildResearchExport(sessions: SessionRecord[], daily: DailyStats[], review: ReviewItem[], docLangs: Map<string, string>, appVersion: string, now = new Date()): ResearchExport {
  return {
    schema: 'imitatio-activity',
    schemaVersion: RESEARCH_SCHEMA_VERSION,
    appVersion,
    exportedAt: now.toISOString(),
    note: 'Activity data only. No text, audio or recordings. Speaking opportunity is an estimate, not proof of speech. Self-reports are optional perceptions, not validated measures. See docs/DATA_DICTIONARY.md.',
    sessions: [...sessions].sort((a, b) => a.startedAt - b.startedAt).map((s) => sessionRow(s, docLangs.get(s.docId))),
    daily: [...daily]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({ date: d.date, listenMs: d.listenMs ?? 0, speakMs: d.speakMs ?? 0, segments: d.segments ?? 0, plays: d.plays ?? 0, recordedMs: d.recordedMs ?? 0, reviews: d.reviews ?? 0 })),
    reviewItems: review.map((r) => ({ doc_id: r.docId, segment_id: r.segId, lang: r.lang, status: r.status, step: r.step, due: r.due, last_reviewed: r.lastReviewed ?? '', days_rated: r.reviews })),
  };
}
