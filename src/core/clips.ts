import type { AudioClip, ImitatioDoc, Segment } from './types';
import { hash } from './segment';

/** Shortest clip kept (seconds). Shorter pieces are merged away when splitting. */
export const MIN_CLIP = 0.2;

const round = (t: number) => Math.round(t * 100) / 100;

/** Sort, clamp to [0, duration], drop invalid or too-short clips, remove overlaps (earlier clip wins). */
export function normaliseClips(clips: AudioClip[], duration: number): AudioClip[] {
  const d = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
  const sorted = clips
    .filter((c) => Number.isFinite(c.start) && Number.isFinite(c.end))
    .map((c) => ({ ...c, start: round(Math.max(0, Math.min(c.start, d))), end: round(Math.max(0, Math.min(c.end, d))) }))
    .filter((c) => c.end - c.start >= MIN_CLIP)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const out: AudioClip[] = [];
  for (const c of sorted) {
    const prev = out[out.length - 1];
    if (prev && c.start < prev.end) {
      const start = prev.end;
      if (c.end - start >= MIN_CLIP) out.push({ ...c, start });
    } else out.push(c);
  }
  return out;
}

/**
 * Split at time t. With no clips yet, the whole recording becomes one clip first.
 * Splitting outside any clip, or too close to a clip edge, changes nothing.
 */
export function splitAt(clips: AudioClip[], t: number, duration: number): AudioClip[] {
  const base = clips.length ? clips : [{ start: 0, end: duration }];
  const i = base.findIndex((c) => t > c.start && t < c.end);
  if (i < 0) return normaliseClips(base, duration);
  const c = base[i];
  if (t - c.start < MIN_CLIP || c.end - t < MIN_CLIP) return normaliseClips(base, duration);
  const left: AudioClip = { start: c.start, end: round(t), text: c.text };
  const right: AudioClip = { start: round(t), end: c.end };
  return normaliseClips([...base.slice(0, i), left, right, ...base.slice(i + 1)], duration);
}

/** Merge clip i with the next one. */
export function mergeWithNext(clips: AudioClip[], i: number): AudioClip[] {
  if (i < 0 || i >= clips.length - 1) return clips;
  const a = clips[i];
  const b = clips[i + 1];
  const text = [a.text, b.text].filter(Boolean).join(' ') || undefined;
  return [...clips.slice(0, i), { start: a.start, end: b.end, text }, ...clips.slice(i + 2)];
}

export function fmtTime(sec: number): string {
  const v = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const m = Math.floor(v / 60);
  const s = v - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

/** Segments for an audio document: the learner-defined clips (ids stable for the same interval). */
export function clipSegments(doc: Pick<ImitatioDoc, 'clips'>): Segment[] {
  return (doc.clips ?? [])
    .filter((c) => c.end > c.start)
    .map((c, i) => ({
      id: `clip-${hash(`${c.start.toFixed(2)}-${c.end.toFixed(2)}`)}`,
      text: c.text?.trim() || `Segment ${i + 1} (${fmtTime(c.start)}–${fmtTime(c.end)})`,
      section: 0,
      paragraph: i,
      clip: { start: c.start, end: c.end },
    }));
}
