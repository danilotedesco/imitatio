import { hash, lineSegments, parseSections, segmentSections } from './segment';
import type { DocTranslation, ImitatioDoc, Segment, StoredAlignment } from './types';

/**
 * Sentence alignment between the practice text and its translation.
 *
 * Translations do not keep sentences one-to-one: a translator may merge two
 * sentences, split one, or add or drop one. The alignment is therefore a list of
 * "beads" (rows), each pairing a run of consecutive practice sentences with a run
 * of consecutive translation sentences: [practice count, translation count].
 * Both texts are covered completely and in order.
 *
 * The automatic alignment is an adaptation of the length-based method of
 * Gale & Church (1993, Computational Linguistics 19(1), 75–102): the lengths of
 * mutual translations are strongly correlated, so a dynamic programme finds the
 * most likely sequence of beads from sentence lengths alone. It needs no
 * dictionary and runs offline. Kept from the paper: the cost
 * −log P(bead) − log P(|δ| ≥ observed), with δ computed as in the paper's appendix
 * (mean of the two lengths, variance 6.8), and the bead priors for 1–1, 1–0/0–1,
 * 2–1/1–2 and 2–2. Changed here, so this is an adaptation, not the published
 * program:
 *   - lengths count letters and digits only, not every character;
 *   - the expected length ratio c is estimated from each pair of texts (the paper
 *     fixes c = 1 for English–French/German), so other language pairs work;
 *   - the paper's combined priors are split evenly between the two directions,
 *     and 3–1 / 1–3 beads (not in the paper) are allowed with a small prior;
 *   - the search is limited to a band around the diagonal, so long texts stay fast;
 *   - chapters always act as anchors, paragraphs only when both texts have the
 *     same number (the paper aligned paragraphs first, then sentences in them).
 * The paper reports about 4% of sentence pairs wrong on its test (UBS reports,
 * English–French and English–German), most of them in 1–0, 0–1 and 2–2 regions;
 * accuracy here is not measured beyond the examples in the tests. The learner can
 * correct any row by hand (moveSentence, joinRows, splitRow).
 */

export type Bead = [number, number];

/**
 * Prior probabilities of each bead type. Gale & Church (1993, Table 5) give
 * 1–1 0.89, "1–0 or 0–1" 0.0099, "2–1 or 1–2" 0.089 and 2–2 0.011; the combined
 * values are split evenly here. 3–1 and 1–3 are an addition (0.003 each).
 */
const BEADS: { t: number; r: number; prior: number }[] = [
  { t: 1, r: 1, prior: 0.89 },
  { t: 1, r: 0, prior: 0.00495 },
  { t: 0, r: 1, prior: 0.00495 },
  { t: 2, r: 1, prior: 0.0445 },
  { t: 1, r: 2, prior: 0.0445 },
  { t: 2, r: 2, prior: 0.011 },
  { t: 3, r: 1, prior: 0.003 },
  { t: 1, r: 3, prior: 0.003 },
];
const VARIANCE = 6.8;
/** Limits of the estimated length ratio: wide, because a character count means different things in different scripts (Chinese uses far fewer characters than English). */
const RATIO_MIN = 0.05;
const RATIO_MAX = 20;
const clampRatio = (x: number) => Math.min(RATIO_MAX, Math.max(RATIO_MIN, x));

/** Standard normal cumulative distribution (Abramowitz & Stegun 26.2.17). */
function normCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp((-x * x) / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
}

function beadCost(lt: number, lr: number, ratio: number, prior: number): number {
  const mean = (lt + lr / ratio) / 2;
  const z = (ratio * lt - lr) / Math.sqrt(Math.max(1, mean) * VARIANCE);
  const p = 2 * (1 - normCdf(Math.abs(z)));
  return -Math.log(prior) - Math.log(Math.max(p, 1e-12));
}

/** Character length used for alignment: letters and digits only, so punctuation and spacing conventions do not matter. */
export function alignLength(text: string): number {
  return text.replace(/[^\p{L}\p{N}]/gu, '').length;
}

/**
 * Gale–Church alignment of two lists of sentence lengths. Returns beads that
 * cover both lists in order. Uses a band around the diagonal so long texts stay
 * fast (O(n·w) rather than O(n·m)).
 */
export function galeChurch(t: number[], r: number[], ratioIn?: number, shared?: (i: number, j: number) => number): Bead[] {
  const n = t.length;
  const m = r.length;
  if (n === 0 && m === 0) return [];
  if (n === 0) return [[0, m]];
  if (m === 0) return t.map(() => [1, 0] as Bead);
  const sumT = t.reduce((a, b) => a + b, 0);
  const sumR = r.reduce((a, b) => a + b, 0);
  const ratio = ratioIn ?? clampRatio(sumT > 0 && sumR > 0 ? sumR / sumT : 1);
  const pt = [0];
  for (const x of t) pt.push(pt[pt.length - 1] + x);
  const pr = [0];
  for (const x of r) pr.push(pr[pr.length - 1] + x);

  // Band half-width: wide enough for the count difference, for drift of a few
  // percent, and for long runs of uneven sentences.
  const W = Math.max(16, Math.ceil(0.05 * Math.max(n, m)), Math.ceil(m / n) + 3, Math.abs(n - m) + 8);
  const lo = new Int32Array(n + 1);
  const hi = new Int32Array(n + 1);
  const off = new Int32Array(n + 2);
  for (let i = 0; i <= n; i++) {
    const c = Math.round((i * m) / n);
    lo[i] = Math.max(0, c - W);
    hi[i] = Math.min(m, c + W);
    off[i + 1] = off[i] + (hi[i] - lo[i] + 1);
  }
  const cost = new Float64Array(off[n + 1]).fill(Infinity);
  const back = new Int8Array(off[n + 1]).fill(-1);
  const at = (i: number, j: number) => (j < lo[i] || j > hi[i] ? -1 : off[i] + (j - lo[i]));
  cost[at(0, 0)] = 0;
  for (let i = 0; i <= n; i++) {
    for (let j = lo[i]; j <= hi[i]; j++) {
      if (i === 0 && j === 0) continue;
      let best = Infinity;
      let bestB = -1;
      for (let b = 0; b < BEADS.length; b++) {
        const bd = BEADS[b];
        const pi = i - bd.t;
        const pj = j - bd.r;
        if (pi < 0 || pj < 0) continue;
        const k = at(pi, pj);
        if (k < 0) continue;
        const prev = cost[k];
        if (prev === Infinity) continue;
        let c = prev + beadCost(pt[i] - pt[pi], pr[j] - pr[pj], ratio, bd.prior);
        if (shared) for (let a = pi; a < i; a++) for (let b2 = pj; b2 < j; b2++) c -= COGNATE_WEIGHT * shared(a, b2);
        if (c < best) {
          best = c;
          bestB = b;
        }
      }
      const k = at(i, j);
      cost[k] = best;
      back[k] = bestB;
    }
  }
  const end = at(n, m);
  if (end < 0 || cost[end] === Infinity) return proportional(n, m);
  const beads: Bead[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const b = BEADS[back[at(i, j)]];
    beads.push([b.t, b.r]);
    i -= b.t;
    j -= b.r;
  }
  return beads.reverse();
}

// ---------- cognates ----------

/**
 * Second signal, simplified from Simard, Foster & Isabelle (1992): words that look
 * alike in both texts. As in the paper, two words of at least four letters are
 * cognates when their first four letters match, ignoring capitals and accents
 * ("municipale" / "municipal"); numbers must be equal. Unlike the paper (a second
 * pass with a binomial score), each match inside a row lowers its cost by
 * COGNATE_WEIGHT in the same pass as the lengths, and punctuation is not used.
 * Texts in different scripts have few matches (numbers only), so the method falls
 * back to lengths alone.
 */
const COGNATE_WEIGHT = 1.2;

export function cognateKeys(text: string): string[] {
  const words = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^\p{N}+$/u.test(w)) out.push(`#${w}`);
    else if (w.length >= 4 && /^\p{Script=Latin}+$/u.test(w)) out.push(w.slice(0, 4));
  }
  return out;
}

function sharedCount(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const k of a) counts.set(k, (counts.get(k) ?? 0) + 1);
  let n = 0;
  for (const k of b) {
    const c = counts.get(k);
    if (c) {
      n++;
      counts.set(k, c - 1);
    }
  }
  return n;
}

/** Shared-word counts between sentences of two lists, computed on demand and cached. */
function sharedFn(t: Segment[], r: Segment[]): (i: number, j: number) => number {
  const tk = t.map((s) => cognateKeys(s.text));
  const rk = r.map((s) => cognateKeys(s.text));
  const cache = new Map<number, number>();
  return (i, j) => {
    const key = i * (r.length + 1) + j;
    let v = cache.get(key);
    if (v === undefined) {
      v = sharedCount(tk[i], rk[j]);
      cache.set(key, v);
    }
    return v;
  };
}

/** Fallback: spread the translation evenly over the practice sentences. */
function proportional(n: number, m: number): Bead[] {
  const beads: Bead[] = [];
  let used = 0;
  for (let i = 0; i < n; i++) {
    const upto = Math.round(((i + 1) * m) / n);
    beads.push([1, upto - used]);
    used = upto;
  }
  return beads;
}

function groupBy<T>(items: T[], key: (x: T) => number): T[][] {
  const out: T[][] = [];
  for (const x of items) {
    const k = key(x);
    (out[k] ??= []).push(x);
  }
  return out.filter(Boolean);
}

function alignRegion(t: Segment[], r: Segment[]): Bead[] {
  const tp = groupBy(t, (s) => s.paragraph);
  const rp = groupBy(r, (s) => s.paragraph);
  const ratio = ratioOf(t, r);
  const run = (tt: Segment[], rr: Segment[]) => galeChurch(tt.map((s) => alignLength(s.text)), rr.map((s) => alignLength(s.text)), ratio, sharedFn(tt, rr));
  if (tp.length > 1 && tp.length === rp.length) return tp.flatMap((tt, i) => run(tt, rp[i]));
  return run(t, r);
}

function ratioOf(t: Segment[], r: Segment[]): number | undefined {
  const a = t.reduce((x, s) => x + alignLength(s.text), 0);
  const b = r.reduce((x, s) => x + alignLength(s.text), 0);
  return a > 0 && b > 0 ? clampRatio(b / a) : undefined;
}

/** Automatic alignment of practice sentences and translation sentences, anchored on chapters and paragraphs when their counts match. */
export function autoAlign(target: Segment[], ref: Segment[]): Bead[] {
  const ts = groupBy(target, (s) => s.section);
  const rs = groupBy(ref, (s) => s.section);
  if (ts.length > 1 && ts.length === rs.length) return ts.flatMap((tt, i) => alignRegion(tt, rs[i]));
  return alignRegion(target, ref);
}

/** True if `beads` cover exactly n practice and m translation sentences with no empty row. */
export function validBeads(beads: unknown, n: number, m: number): beads is Bead[] {
  if (!Array.isArray(beads)) return false;
  let a = 0;
  let b = 0;
  for (const x of beads) {
    if (!Array.isArray(x) || x.length !== 2) return false;
    const [t, r] = x;
    if (!Number.isInteger(t) || !Number.isInteger(r) || t < 0 || r < 0 || t + r === 0) return false;
    a += t;
    b += r;
  }
  return a === n && b === m;
}

// ---------- the bilingual view of a document ----------

export interface AlignRow {
  /** Practice sentences [t0, t1). */
  t0: number;
  t1: number;
  /** Translation sentences [r0, r1). */
  r0: number;
  r1: number;
}

export interface BilingualMap {
  /** Identifies the two sentence lists; stored with a manual alignment. */
  key: string;
  lang: string;
  target: Segment[];
  ref: Segment[];
  beads: Bead[];
  rows: AlignRow[];
  /** Row of each practice sentence. */
  rowOfTarget: number[];
  /** The learner's corrected alignment is in use (possibly carried over after an edit). */
  manual: boolean;
  /** A corrected alignment exists but was made for a different version of the texts and could not be carried over. */
  stale: boolean;
  /** The corrected alignment was carried over after an edit: rows around the change were aligned again automatically. */
  remapped: boolean;
  /** Per row: confirmed by the learner. */
  checked: boolean[];
  /** Paragraph boundaries are fixed points of the automatic alignment (both texts have the same paragraphs in each chapter). */
  paragraphsAnchored: boolean;
}

/** True when autoAlign anchors every paragraph: same number of chapters (or one each) and the same number of paragraphs in each. */
function paragraphsMatch(target: Segment[], ref: Segment[]): boolean {
  const ts = groupBy(target, (s) => s.section);
  const rs = groupBy(ref, (s) => s.section);
  const regions: [Segment[], Segment[]][] = ts.length > 1 && ts.length === rs.length ? ts.map((t, i) => [t, rs[i]]) : [[target, ref]];
  return regions.every(([t, r]) => groupBy(t, (s) => s.paragraph).length === groupBy(r, (s) => s.paragraph).length);
}

/** Translation sentences: by punctuation, or one per line if the learner chose that. */
export function refSegments(tr: Pick<DocTranslation, 'text' | 'lang' | 'split'>): Segment[] {
  return tr.split === 'lines' ? lineSegments(tr.text) : segmentSections(parseSections(tr.text, ''), 'sentence', tr.lang);
}

/**
 * Carries a corrected alignment over to edited texts. Sentence ids come from the
 * sentence text, so a sentence that was not edited keeps its id. Saved rows whose
 * sentences all still exist, consecutively and in order, are kept with their
 * confirmed state; the sentences between kept rows (new or edited ones) are
 * aligned again automatically and left unconfirmed. Returns null if the saved
 * alignment has no sentence ids (made before 0.3 previews) or is damaged.
 */
export function remapAlignment(saved: StoredAlignment, target: Segment[], ref: Segment[]): { beads: Bead[]; checked: boolean[]; kept: number; redone: number } | null {
  const { targetIds, refIds } = saved;
  if (!targetIds || !refIds || !validBeads(saved.beads, targetIds.length, refIds.length)) return null;
  const tMap = diffMap(targetIds, target.map((s) => s.id));
  const rMap = diffMap(refIds, ref.map((s) => s.id));
  const tLen = target.map((s) => alignLength(s.text));
  const rLen = ref.map((s) => alignLength(s.text));
  const ratio = ratioOf(target, ref);
  // Old rows, expressed in new sentence positions (null if a sentence is gone or out of order).
  type Old = { t0: number; t1: number; r0: number; r1: number; nt: number; nr: number; checked: boolean };
  const old: (Old | null)[] = [];
  let ot = 0;
  let or = 0;
  saved.beads.forEach(([a, b], i) => {
    const run = (start: number, count: number, m: Int32Array): [number, number] | null => {
      if (count === 0) return [-1, -1];
      const first = m[start];
      if (first < 0) return null;
      for (let k = 1; k < count; k++) if (m[start + k] !== first + k) return null;
      return [first, first + count];
    };
    const tr = run(ot, a, tMap);
    const rr = run(or, b, rMap);
    ot += a;
    or += b;
    old.push(tr && rr ? { t0: tr[0], t1: tr[1], r0: rr[0], r1: rr[1], nt: a, nr: b, checked: saved.checked?.[i] ?? true } : null);
  });
  const beads: Bead[] = [];
  const checked: boolean[] = [];
  let tc = 0;
  let rc = 0;
  let kept = 0;
  let redone = 0;
  const fill = (tEnd: number, rEnd: number) => {
    if (tEnd === tc && rEnd === rc) return;
    for (const b of galeChurch(tLen.slice(tc, tEnd), rLen.slice(rc, rEnd), ratio, sharedFn(target.slice(tc, tEnd), ref.slice(rc, rEnd)))) {
      beads.push(b);
      checked.push(false);
      redone++;
    }
    tc = tEnd;
    rc = rEnd;
  };
  for (const o of old) {
    if (!o) continue;
    const fitsT = o.nt === 0 || o.t0 === tc;
    const fitsR = o.nr === 0 || o.r0 === rc;
    if (fitsT && fitsR) {
      // Continues exactly where the previous kept row ended.
      beads.push([o.nt, o.nr]);
      checked.push(o.checked);
      kept++;
      if (o.nt) tc = o.t1;
      if (o.nr) rc = o.r1;
      continue;
    }
    // After a gap: only a row with sentences on both sides can anchor the gap.
    if (o.nt === 0 || o.nr === 0 || o.t0 < tc || o.r0 < rc) continue;
    fill(o.t0, o.r0);
    beads.push([o.nt, o.nr]);
    checked.push(o.checked);
    kept++;
    tc = o.t1;
    rc = o.r1;
  }
  fill(target.length, ref.length);
  if (!validBeads(beads, target.length, ref.length)) return null;
  return { beads, checked, kept, redone };
}

/**
 * Which old sentence is which new sentence: an ordered diff of the two id lists
 * (common start and end, then the longest common subsequence of the changed
 * middle). Ids are compared without their "-n" occurrence suffix, which changes
 * when an earlier copy of a repeated sentence is edited. Returns, for each old
 * position, the new position or −1.
 */
export function diffMap(oldIds: string[], newIds: string[]): Int32Array {
  const base = (id: string) => id.replace(/-\d+$/, '');
  const a = oldIds.map(base);
  const b = newIds.map(base);
  const out = new Int32Array(a.length).fill(-1);
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) {
    out[p] = p;
    p++;
  }
  let ea = a.length;
  let eb = b.length;
  while (ea > p && eb > p && a[ea - 1] === b[eb - 1]) {
    ea--;
    eb--;
    out[ea] = eb;
  }
  const n = ea - p;
  const m = eb - p;
  // A very large changed middle (whole texts replaced) is left unmatched.
  if (n === 0 || m === 0 || n * m > 4_000_000) return out;
  const w = m + 1;
  const L = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) L[i * w + j] = a[p + i] === b[p + j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[p + i] === b[p + j]) {
      out[p + i] = p + j;
      i++;
      j++;
    } else if (L[(i + 1) * w + j] >= L[i * w + j + 1]) i++;
    else j++;
  }
  return out;
}

/** The alignment to store for a document: rows plus the sentence ids they refer to. */
export function storedAlignment(map: Pick<BilingualMap, 'key' | 'target' | 'ref'>, beads: Bead[], checked: boolean[]): StoredAlignment {
  return { key: map.key, beads, updatedAt: Date.now(), targetIds: map.target.map((s) => s.id), refIds: map.ref.map((s) => s.id), checked };
}

export function alignmentKey(target: Segment[], ref: Segment[]): string {
  return hash(`${target.map((s) => s.id).join(',')}|${ref.map((s) => s.id).join(',')}`);
}

export function rowsOf(beads: Bead[]): AlignRow[] {
  const rows: AlignRow[] = [];
  let t = 0;
  let r = 0;
  for (const [a, b] of beads) {
    rows.push({ t0: t, t1: t + a, r0: r, r1: r + b });
    t += a;
    r += b;
  }
  return rows;
}

/** Sentence lists and alignment of a document with a translation, or null if it has none. */
export function buildBilingual(doc: Pick<ImitatioDoc, 'text' | 'lang' | 'title' | 'translation'>, beadsOverride?: Bead[]): BilingualMap | null {
  const tr = doc.translation;
  if (!tr || !tr.text.trim()) return null;
  const target = segmentSections(parseSections(doc.text, doc.title), 'sentence', doc.lang);
  const ref = refSegments(tr);
  const key = alignmentKey(target, ref);
  const saved = tr.alignment;
  const savedOk = !!saved && saved.key === key && validBeads(saved.beads, target.length, ref.length);
  const remap = saved && !savedOk ? remapAlignment(saved, target, ref) : null;
  let beads: Bead[];
  let checked: boolean[];
  if (beadsOverride) {
    beads = beadsOverride;
    checked = beads.map(() => false);
  } else if (savedOk) {
    beads = saved!.beads;
    checked = beads.map((_, i) => saved!.checked?.[i] ?? true);
  } else if (remap) {
    beads = remap.beads;
    checked = remap.checked;
  } else {
    beads = autoAlign(target, ref);
    checked = beads.map(() => false);
  }
  const rows = rowsOf(beads);
  const rowOfTarget: number[] = new Array(target.length).fill(0);
  rows.forEach((row, i) => {
    for (let k = row.t0; k < row.t1; k++) rowOfTarget[k] = i;
  });
  return {
    key,
    lang: tr.lang,
    target,
    ref,
    beads,
    rows,
    rowOfTarget,
    manual: !beadsOverride && (savedOk || !!remap),
    stale: !beadsOverride && !!saved && !savedOk && !remap,
    remapped: !beadsOverride && !!remap,
    checked,
    paragraphsAnchored: paragraphsMatch(target, ref),
  };
}

/**
 * How sure a row is: confirmed by the learner; automatic and plausible
 * (one sentence to one sentence, similar lengths); approximate (grouped
 * differently or very different lengths); or unmatched (one side is empty).
 * Only "confirmed" rows are presented as certain.
 */
export type RowStatus = 'confirmed' | 'auto' | 'approximate' | 'unmatched';

export function rowStatus(map: Pick<BilingualMap, 'target' | 'ref' | 'rows' | 'checked'>, i: number): RowStatus {
  return rowStatuses(map)[i];
}

const STATUS_ORDER: RowStatus[] = ['confirmed', 'auto', 'approximate', 'unmatched'];

export interface SegmentTranslation {
  /** Translation sentence indices, in order. */
  ref: number[];
  text: string;
  /** The translation shown also covers text outside this segment (a phrase, or a row that joins several sentences). */
  wider: boolean;
  /** Alignment rows involved. */
  rows: number[];
  /** The least certain status among the rows involved; "unmatched" when no translation is aligned. */
  status: RowStatus;
}

/** The practice sentences that a segment (phrase, sentence or paragraph) overlaps. */
export function targetSentencesOf(map: BilingualMap, seg: Segment): number[] {
  const out: number[] = [];
  const s0 = seg.offset ?? 0;
  const s1 = seg.offset === undefined ? Infinity : s0 + seg.text.length;
  map.target.forEach((t, i) => {
    if (t.section !== seg.section || t.paragraph !== seg.paragraph) return;
    const a = t.offset ?? 0;
    const b = a + t.text.length;
    if (a < s1 && b > s0) out.push(i);
  });
  return out;
}

/** The translation aligned with a practice segment at any level. */
export function translationFor(map: BilingualMap, seg: Segment): SegmentTranslation {
  const sentences = targetSentencesOf(map, seg);
  const rows = [...new Set(sentences.map((i) => map.rowOfTarget[i]))].sort((a, b) => a - b);
  const ref: number[] = [];
  let wider = false;
  const s0 = seg.offset ?? 0;
  const s1 = seg.offset === undefined ? Infinity : s0 + seg.text.length;
  for (const ri of rows) {
    const row = map.rows[ri];
    for (let k = row.r0; k < row.r1; k++) ref.push(k);
    for (let k = row.t0; k < row.t1; k++) {
      const t = map.target[k];
      const a = t.offset ?? 0;
      if (t.section !== seg.section || t.paragraph !== seg.paragraph || a < s0 || a + t.text.length > s1) wider = true;
    }
  }
  let status: RowStatus = ref.length === 0 ? 'unmatched' : 'confirmed';
  if (ref.length > 0) {
    for (const ri of rows) {
      const st = rowStatus(map, ri);
      if (STATUS_ORDER.indexOf(st) > STATUS_ORDER.indexOf(status)) status = st;
    }
    // A translation next to a partly unmatched passage is at best approximate.
    if (status === 'unmatched') status = 'approximate';
    // A whole paragraph whose boundaries are anchored: how the sentences inside are
    // grouped does not change which translation is shown.
    if (status === 'approximate' && !wider && map.paragraphsAnchored && !map.manual && seg.offset === 0) {
      const inPara = map.target.filter((t) => t.section === seg.section && t.paragraph === seg.paragraph).length;
      if (sentences.length === inPara) status = 'auto';
    }
  }
  return { ref, rows, wider, status, text: ref.map((k) => map.ref[k].text).join(' ') };
}

/**
 * Translation sentences to show beside each practice paragraph ("section:paragraph"),
 * for the side-by-side reader. A row belongs to the paragraph of its first practice
 * sentence; a row with no practice sentence joins the paragraph before it.
 */
export function translationByParagraph(map: BilingualMap): Map<string, number[]> {
  const out = new Map<string, number[]>();
  let lastKey = map.target[0] ? `${map.target[0].section}:${map.target[0].paragraph}` : '0:0';
  for (const row of map.rows) {
    if (row.t1 > row.t0) {
      const t = map.target[row.t0];
      lastKey = `${t.section}:${t.paragraph}`;
    }
    const list = out.get(lastKey) ?? [];
    for (let k = row.r0; k < row.r1; k++) list.push(k);
    out.set(lastKey, list);
  }
  return out;
}

// ---------- manual correction ----------

function clean(beads: Bead[]): Bead[] {
  return beads.filter(([t, r]) => t + r > 0);
}

/** Join row i with the row after it. */
export function joinRows(beads: Bead[], i: number): Bead[] {
  if (i < 0 || i >= beads.length - 1) return beads;
  const out = beads.slice();
  out.splice(i, 2, [beads[i][0] + beads[i + 1][0], beads[i][1] + beads[i + 1][1]]);
  return out;
}

/** Split row i after its first sentence on each side (a 1–1 row becomes 1–0 and 0–1). */
export function splitRow(beads: Bead[], i: number): Bead[] {
  const b = beads[i];
  if (!b) return beads;
  const [t, r] = b;
  let first: Bead;
  if (t === 1 && r === 1) first = [1, 0];
  else first = [Math.min(t, 1), Math.min(r, 1)];
  const second: Bead = [t - first[0], r - first[1]];
  if (second[0] + second[1] === 0 || first[0] + first[1] === 0) return beads;
  const out = beads.slice();
  out.splice(i, 1, first, second);
  return out;
}

/**
 * Move one sentence across a row boundary on one side:
 * "up" moves the first sentence of row i to the end of row i−1;
 * "down" moves the last sentence of row i to the start of row i+1 (a new row if i is last).
 */
export function moveSentence(beads: Bead[], i: number, side: 'target' | 'ref', dir: 'up' | 'down'): Bead[] {
  const k = side === 'target' ? 0 : 1;
  const b = beads[i];
  if (!b || b[k] === 0) return beads;
  const out = beads.map((x) => [x[0], x[1]] as Bead);
  if (dir === 'up') {
    if (i === 0) return beads;
    out[i][k] -= 1;
    out[i - 1][k] += 1;
  } else {
    if (i === out.length - 1) out.push([0, 0]);
    out[i][k] -= 1;
    out[i + 1][k] += 1;
  }
  return clean(out);
}

/**
 * Rows that are worth a look on their own: not one-to-one, or with lengths that
 * differ more than translations usually do (|δ| of Gale & Church above 1.64, which
 * a correct pair exceeds about one time in ten).
 */
export function rowNeedsCheck(map: Pick<BilingualMap, 'target' | 'ref'>, row: AlignRow, ratio: number): boolean {
  const nt = row.t1 - row.t0;
  const nr = row.r1 - row.r0;
  if (nt !== 1 || nr !== 1) return true;
  const lt = alignLength(map.target[row.t0].text);
  const lr = alignLength(map.ref[row.r0].text);
  const mean = (lt + lr / ratio) / 2;
  return Math.abs(ratio * lt - lr) / Math.sqrt(Math.max(1, mean) * VARIANCE) > 1.64;
}

const statusCache = new WeakMap<object, RowStatus[]>();

/**
 * Status of every row (see RowStatus). A one-to-one row between two doubtful rows
 * is doubtful too: when the alignment goes wrong, it usually goes wrong over
 * several neighbouring rows.
 */
export function rowStatuses(map: Pick<BilingualMap, 'target' | 'ref' | 'rows' | 'checked'>): RowStatus[] {
  const hit = statusCache.get(map);
  if (hit) return hit;
  const ratio = lengthRatio(map);
  const own = map.rows.map((row) => (row.t1 === row.t0 || row.r1 === row.r0 ? 'unmatched' : rowNeedsCheck(map, row, ratio) ? 'approximate' : 'auto') as RowStatus);
  const doubtful = (i: number) => own[i] === 'approximate' || own[i] === 'unmatched'; // undefined (outside) is not doubtful
  // Runs of at most two plausible rows between doubtful rows.
  const between = (i: number) =>
    (doubtful(i - 1) && (doubtful(i + 1) || (own[i + 1] === 'auto' && doubtful(i + 2)))) || (own[i - 1] === 'auto' && doubtful(i - 2) && doubtful(i + 1));
  const out = own.map((st, i) => {
    if (map.checked[i]) return 'confirmed';
    if (st === 'auto' && between(i)) return 'approximate';
    return st;
  });
  statusCache.set(map, out);
  return out;
}

export function lengthRatio(map: Pick<BilingualMap, 'target' | 'ref'>): number {
  return ratioOf(map.target, map.ref) ?? 1;
}
