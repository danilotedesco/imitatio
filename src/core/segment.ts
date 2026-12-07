import { baseLang } from './languages';
import type { Section, Segment, SegmentLevel } from './types';

/** Pair separator used for prompt/response paragraphs ("target || prompt"). */
export const PAIR_SEPARATOR = '||';

const COMMON_ABBR = ['etc', 'e.g', 'i.e', 'vs', 'cf', 'ca', 'approx', 'no', 'nr', 'vol', 'pp', 'p', 'ed', 'eds', 'fig', 'ch', 'chap', 'cap', 'op', 'cit', 'ibid', 'al'];

/**
 * Abbreviations that often end a sentence ("…at 9 a.m. Please arrive", "…ecc. Leggete").
 * After these, a following capitalised word starts a new sentence.
 */
const TERMINAL_ABBR = new Set(['etc', 'a.m', 'p.m', 'ecc', 'usw']);

const ABBREVIATIONS: Record<string, string[]> = {
  en: ['mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'mt', 'inc', 'ltd', 'co', 'corp', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'gen', 'gov', 'rev', 'u.s', 'u.k', 'a.m', 'p.m'],
  fr: ['m', 'mm', 'mme', 'mlle', 'dr', 'pr', 'st', 'ste', 'av', 'apr', 'env', 'p.ex', 'c.-à-d'],
  it: ['sig', 'sigg', 'sig.ra', 'dott', 'dr', 'prof', 'ing', 'avv', 'on', 'pag', 'sec', 'ecc', 'es'],
  es: ['sr', 'sra', 'srta', 'dr', 'dra', 'prof', 'ud', 'uds', 'pág', 'sig', 'aprox', 'núm', 'ej', 'av', 'gral'],
  pt: ['sr', 'sra', 'srta', 'dr', 'dra', 'prof', 'profa', 'pág', 'av', 'ex', 'v.ex', 'exma', 'exmo', 'aprox', 'núm', 'cia', 'ltda'],
  de: ['hr', 'fr', 'dr', 'prof', 'bzw', 'ca', 'usw', 'z.b', 'd.h', 'u.a', 'vgl', 'evtl', 'ggf', 'nr', 'str', 'st', 's'],
  la: ['c', 'cn', 'l', 'm', 'p', 'q', 's', 'sex', 't', 'ti', 'ap', 'd', 'k'],
};

function abbreviationSet(lang: string): Set<string> {
  return new Set([...COMMON_ABBR, ...(ABBREVIATIONS[baseLang(lang)] ?? [])]);
}

/** Normalise whitespace inside a paragraph. */
export function normaliseParagraph(p: string): string {
  return p.replace(/\s+/g, ' ').trim();
}

/** Split document text into sections ("# Heading" lines) and paragraphs (blank lines). */
export function parseSections(text: string, fallbackTitle = ''): Section[] {
  const sections: Section[] = [];
  let current: Section = { title: fallbackTitle, paragraphs: [] };
  let buffer: string[] = [];
  const flush = () => {
    const p = normaliseParagraph(buffer.join(' '));
    if (p) current.paragraphs.push(p);
    buffer = [];
  };
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = /^#{1,6}\s+(.+)$/.exec(raw.trim());
    if (heading) {
      flush();
      if (current.paragraphs.length > 0 || sections.length > 0 || current.title !== fallbackTitle) {
        if (current.paragraphs.length > 0) sections.push(current);
      }
      current = { title: heading[1].trim(), paragraphs: [] };
      continue;
    }
    if (raw.trim() === '') flush();
    else buffer.push(raw);
  }
  flush();
  if (current.paragraphs.length > 0 || sections.length === 0) sections.push(current);
  return sections;
}

// Closing quotes/brackets that may follow sentence-final punctuation. “ and ‹ › are
// included because German („…“) and some French texts close with them.
const CLOSERS = `"'”’»“›)]}`;
const OPENERS = `"'“‘«„‹([{¿¡`;
const DASHES = '-–—';

/**
 * Rule-based sentence splitter. Splits after . ! ? … (plus closing quotes or
 * brackets) when followed by whitespace and an uppercase letter, digit or
 * opening quote, unless the token before the period is a known abbreviation,
 * an initial, or (in German) an ordinal number.
 */
export function splitSentences(paragraph: string, lang = 'en'): string[] {
  const text = normaliseParagraph(paragraph);
  if (!text) return [];
  if (isUnicased(text)) return splitUnicased(text);
  const abbr = abbreviationSet(lang);
  const isGerman = baseLang(lang) === 'de';
  const out: string[] = [];
  let start = 0;
  const re = /[.!?…]+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let end = m.index + m[0].length;
    for (;;) {
      if (end < text.length && CLOSERS.includes(text[end])) end++;
      // French spacing: "Bonjour ! » Il partit." (space before the closing guillemet).
      else if (/\s/.test(text[end] ?? '') && '»›'.includes(text[end + 1] ?? '')) end += 2;
      else break;
    }
    if (end >= text.length) break;
    if (!/\s/.test(text[end])) continue;
    let next = end;
    while (next < text.length && /\s/.test(text[next])) next++;
    let nextChar = text[next] ?? '';
    if (DASHES.includes(nextChar)) {
      // Dialogue dashes: "—¿Vienes? —preguntó ella." continues the sentence when the
      // text after the dash starts in lower case (a speech tag); a new line of
      // dialogue starts with a capital or an opening mark.
      let k = next + 1;
      while (k < text.length && /\s/.test(text[k])) k++;
      nextChar = text[k] ?? '';
    }
    const startsNew = /[\p{Lu}\p{N}]/u.test(nextChar) || OPENERS.includes(nextChar);
    if (!startsNew) continue;
    if (m[0] === '.') {
      const before = text.slice(start, m.index);
      const token = (/([\p{L}\p{N}.\-]+)$/u.exec(before)?.[1] ?? '').toLowerCase();
      if (token && abbr.has(token) && !(TERMINAL_ABBR.has(token) && /\p{Lu}/u.test(nextChar))) continue;
      // German street names: "Goethestr. 12", "Hauptstr. 5".
      if (isGerman && /str$/.test(token) && /\p{N}/u.test(nextChar)) continue;
      // List enumerators at the start of a sentence: "1. First item. 2. Second item."
      if (/^\d{1,3}$/.test(token) && before.trim() === token) continue;
      // Single-letter initials such as "J. R. R. Tolkien".
      if (/^\p{L}$/u.test(token)) continue;
      // German ordinals: "am 3. Oktober".
      // A four-digit number before a capital is far more often a year ending the sentence
      // ("…als 2010. Siehe …") than an ordinal.
      if (isGerman && /^\d{1,3}$/.test(token) && /\p{Ll}|\p{Lu}/u.test(nextChar)) continue;
    }
    out.push(text.slice(start, end).trim());
    start = next;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/** True when most letters belong to scripts without capital letters (Arabic, Hebrew, Devanagari, Chinese, Japanese, Korean, Thai…). */
export function isUnicased(text: string): boolean {
  let letters = 0;
  let cased = 0;
  for (const ch of text) {
    if (!/\p{L}/u.test(ch)) continue;
    letters++;
    if (ch.toLowerCase() !== ch.toUpperCase()) cased++;
    if (letters >= 400) break;
  }
  return letters > 0 && cased / letters < 0.5;
}

// Sentence-final marks of scripts without capitals: full-width marks (Chinese,
// Japanese), Arabic question mark, Devanagari danda, Armenian, Ethiopic, Burmese,
// Urdu full stop. Full-width marks end a sentence even without a following space.
const UNICASED_END = '.!?…。！？؟۔।॥։።၊။';
const FULLWIDTH_END = '。！？';

/**
 * Deterministic splitter for scripts without capital letters: a sentence ends at
 * a final mark followed by a space, or at a full-width mark. The same rule runs
 * in every browser, so sentence ids, and therefore saved alignments, match across
 * devices (Intl.Segmenter differs between engines). Thai and Lao usually have no
 * sentence marks at all: use "one sentence per line" for those translations.
 */
function splitUnicased(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (!UNICASED_END.includes(ch)) {
      i++;
      continue;
    }
    let end = i + 1;
    while (end < text.length && (UNICASED_END.includes(text[end]) || CLOSERS.includes(text[end]) || '」』）】'.includes(text[end]))) end++;
    const fullWidth = FULLWIDTH_END.includes(ch);
    if (end >= text.length) break;
    if (fullWidth || /\s/.test(text[end])) {
      // A full stop between digits ("3.5") is not a sentence end.
      if (!(ch === '.' && /\d/.test(text[i - 1] ?? '') && /\d/.test(text[end] ?? ''))) {
        const piece = text.slice(start, end).trim();
        if (piece) out.push(piece);
        start = end;
      }
    }
    i = end;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/**
 * Sentences taken one per line, for texts whose sentence ends cannot be found by
 * punctuation. Chapters (# lines) and paragraphs (blank lines) work as usual.
 */
export function lineSegments(text: string): Segment[] {
  const segments: Segment[] = [];
  const seen = new Map<string, number>();
  let section = 0;
  let paragraph = 0;
  let offset = 0;
  let inPara = false;
  let any = false;
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (/^#{1,6}\s+/.test(line)) {
      if (any) section++;
      paragraph = 0;
      offset = 0;
      inPara = false;
      continue;
    }
    if (!line) {
      if (inPara) paragraph++;
      offset = 0;
      inPara = false;
      continue;
    }
    const base = hash(line);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    segments.push({ id: n === 0 ? base : `${base}-${n}`, text: line, section, paragraph, offset });
    offset += line.length + 1;
    inPara = true;
    any = true;
  }
  return segments;
}

function wordCount(s: string): number {
  return s.split(/\s+/).filter(Boolean).length;
}

/**
 * Split a sentence into phrases at clause punctuation (, ; : – —) and merge
 * pieces that would be shorter than `minWords`, so phrases stay speakable.
 */
export function splitPhrases(sentence: string, minWords = 3, maxWords = 12): string[] {
  const parts = sentence.split(/(?<=[,;:])\s+|\s+(?=[–—]\s)/u).map((p) => p.trim()).filter(Boolean);
  const merged: string[] = [];
  let buffer = '';
  for (const part of parts) {
    buffer = buffer ? `${buffer} ${part}` : part;
    if (wordCount(buffer) >= minWords) {
      merged.push(buffer);
      buffer = '';
    }
  }
  if (buffer) {
    if (merged.length > 0 && wordCount(merged[merged.length - 1]) + wordCount(buffer) <= maxWords + minWords) merged[merged.length - 1] += ` ${buffer}`;
    else merged.push(buffer);
  }
  return merged;
}

/** FNV-1a 32-bit hash, hex. */
export function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function splitPair(paragraph: string): { target: string; prompt?: string } {
  const idx = paragraph.indexOf(PAIR_SEPARATOR);
  if (idx < 0) return { target: paragraph };
  const target = paragraph.slice(0, idx).trim();
  const prompt = paragraph.slice(idx + PAIR_SEPARATOR.length).trim();
  return prompt ? { target, prompt } : { target };
}

/** Turn sections into practice segments at the requested level. */
export function segmentSections(sections: Section[], level: SegmentLevel, lang: string): Segment[] {
  const segments: Segment[] = [];
  const seen = new Map<string, number>();
  const push = (text: string, section: number, paragraph: number, offset: number, prompt?: string) => {
    if (!text.trim()) return;
    const base = hash(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const seg: Segment = { id: n === 0 ? base : `${base}-${n}`, text, section, paragraph, offset };
    if (prompt !== undefined) seg.prompt = prompt;
    segments.push(seg);
  };
  sections.forEach((section, si) => {
    section.paragraphs.forEach((para, pi) => {
      const { target, prompt } = splitPair(para);
      // Pairs are atomic: a prompt belongs to the whole target.
      if (prompt !== undefined || level === 'paragraph') {
        push(target, si, pi, 0, prompt);
        return;
      }
      // Offsets are character positions in the normalised paragraph, so the same
      // place in the text can be found again at another level (see mapPosition).
      const norm = normaliseParagraph(target);
      let cursor = 0;
      for (const sentence of splitSentences(target, lang)) {
        const sOff = Math.max(cursor, norm.indexOf(sentence, cursor));
        cursor = sOff + sentence.length;
        if (level === 'sentence') push(sentence, si, pi, sOff);
        else {
          let pc = 0;
          for (const phrase of splitPhrases(sentence)) {
            const pOff = Math.max(pc, sentence.indexOf(phrase, pc));
            pc = pOff + phrase.length;
            push(phrase, si, pi, sOff + pOff);
          }
        }
      }
    });
  });
  return segments;
}

export function segmentText(text: string, level: SegmentLevel, lang: string): Segment[] {
  return segmentSections(parseSections(text), level, lang);
}

/** A place in the text: section, paragraph and character offset in the normalised paragraph. */
export interface TextPosition {
  section: number;
  paragraph: number;
  offset: number;
}

export function positionOf(seg: Segment): TextPosition {
  return { section: seg.section, paragraph: seg.paragraph, offset: seg.offset ?? 0 };
}

/**
 * Index of the segment in `to` that contains `pos`, so the reader keeps the same
 * place when the text is re-segmented at another level. Falls back to the
 * nearest following segment, then to the last one.
 */
export function mapPosition(pos: TextPosition, to: Segment[]): number {
  if (to.length === 0) return 0;
  let best = -1;
  for (let i = 0; i < to.length; i++) {
    const s = to[i];
    if (s.section !== pos.section || s.paragraph !== pos.paragraph) continue;
    if ((s.offset ?? 0) <= pos.offset) best = i;
    else break;
  }
  if (best >= 0) return best;
  const next = to.findIndex((s) => s.section > pos.section || (s.section === pos.section && s.paragraph >= pos.paragraph));
  return next >= 0 ? next : to.length - 1;
}
