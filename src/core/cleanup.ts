/**
 * Optional clean-up of extracted text, mainly for PDFs and academic papers.
 * Every step is optional and conservative; the user reviews the result in an
 * editable preview before saving.
 */
export interface CleanupOptions {
  /** Join lines broken inside paragraphs (PDF line wrapping) and fix hyphenation. */
  joinLines: boolean;
  /** Remove numeric citation markers like [12], [3–5] and author-year citations like (Smith, 2020). */
  removeCitations: boolean;
  /** Remove standalone page numbers and lines repeated on many pages (running headers/footers). */
  removePageArtifacts: boolean;
  /** Drop everything after a final "References" / "Bibliography" heading. */
  removeReferences: boolean;
}

export const DEFAULT_CLEANUP: CleanupOptions = {
  joinLines: true,
  removeCitations: false,
  removePageArtifacts: true,
  removeReferences: false,
};

const REFERENCE_HEADINGS = /^(#+\s*)?(references|bibliography|works cited|referências( bibliográficas)?|bibliografia|bibliografía|références|literaturverzeichnis|literatur)\s*:?$/i;

export function removeCitationMarkers(text: string): string {
  return text
    .replace(/\s?\[(\d+([–\-,]\s?\d+)*)\]/g, '')
    .replace(/\s?\((?:[A-Z][\p{L}'\-]+(?: et al\.)?(?:,| and| &| e| y| und)? ?)+,? \d{4}[a-z]?(?:[;,] ?(?:[A-Z][\p{L}'\-]+(?: et al\.)?,? )?\d{4}[a-z]?)*(?:, p+\. ?\d+(?:[–\-]\d+)?)?\)/gu, '');
}

const LABELLED_PAGE = /^(page|p\.|pág\.|pag\.|pagina|página|seite|s\.)\s*\d{1,4}(\s*(of|de|di|von|\/)\s*\d{1,4})?$/i;
const BARE_NUMBER = /^\d{1,4}(\s*(of|de|di|von|\/)\s*\d{1,4})?$/i;

/**
 * Remove page numbers and running headers/footers.
 *
 * - "Page 12", "p. 12", "12 / 30" style lines are removed anywhere.
 * - A bare number ("12") is removed only where a page number is likely: inside a
 *   wrapped paragraph (text lines directly above and below) or among the first
 *   or last two lines of a PDF page. A number standing as its own paragraph
 *   (e.g. "1984" as a title) is kept.
 * - Lines repeated on many pages (headers/footers) are removed only when the
 *   text has page breaks (\f), i.e. came from a PDF.
 */
export function removePageArtifacts(lines: string[]): string[] {
  const counts = new Map<string, number>();
  for (const l of lines) {
    const key = l.trim().replace(/\d+/g, '#');
    if (key.length > 0 && key.length < 80) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const pageMarkers = lines.filter((l) => l.includes('\f')).length;
  const threshold = Math.max(3, Math.floor(pageMarkers * 0.5));
  // Distance (in non-empty lines) from the nearest page break, for PDF text.
  const nearBreak = new Array<boolean>(lines.length).fill(false);
  if (pageMarkers > 0) {
    const mark = (from: number, step: number) => {
      let seen = 0;
      for (let i = from; i >= 0 && i < lines.length && seen < 2; i += step) {
        if (lines[i].includes('\f') && i !== from) break;
        if (lines[i].replace(/\f/g, '').trim()) {
          nearBreak[i] = true;
          seen++;
        }
      }
    };
    mark(0, 1);
    mark(lines.length - 1, -1);
    lines.forEach((l, i) => {
      if (!l.includes('\f')) return;
      if (l.replace(/\f/g, '').trim()) nearBreak[i] = true;
      mark(i - 1, -1);
      mark(i + 1, 1);
    });
  }
  const filled = (i: number) => i >= 0 && i < lines.length && lines[i].replace(/\f/g, '').trim() !== '';
  return lines.filter((l, i) => {
    const t = l.trim().replace(/\f/g, '');
    if (LABELLED_PAGE.test(t)) return false;
    if (BARE_NUMBER.test(t) && (nearBreak[i] || (filled(i - 1) && filled(i + 1)))) return false;
    const key = t.replace(/\d+/g, '#');
    if (key.length > 0 && (counts.get(key) ?? 0) >= threshold && pageMarkers >= 3) return false;
    return true;
  });
}

/**
 * Join wrapped lines: a single newline inside a paragraph becomes a space,
 * "hyphen-\nated" words are rejoined, blank lines and headings are kept.
 */
export function joinWrappedLines(text: string): string {
  const lines = text.split('\n');
  // Words seen elsewhere in the text decide whether "well-\nknown" was a real
  // compound (keep the hyphen) or a line-break hyphenation (remove it).
  const words = new Set((text.toLowerCase().match(/[\p{L}][\p{L}-]*[\p{L}]/gu) ?? []).filter((w) => !w.endsWith('-')));
  const joinHyphenated = (para: string, line: string) => {
    const left = /([\p{L}-]*\p{L})-$/u.exec(para)?.[1] ?? '';
    const right = /^\p{L}+/u.exec(line)?.[0] ?? '';
    const compound = `${left}-${right}`.toLowerCase();
    const merged = `${left}${right}`.toLowerCase();
    if (words.has(compound) && !words.has(merged)) return para + line; // keep "well-known"
    return para.slice(0, -1) + line; // "para-\ngraph" → "paragraph"
  };
  const out: string[] = [];
  let para = '';
  const flush = () => {
    if (para) out.push(para);
    para = '';
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      out.push('');
      continue;
    }
    if (/^#{1,6}\s/.test(line)) {
      flush();
      out.push(line);
      continue;
    }
    if (!para) para = line;
    else if (/\p{Ll}-$/u.test(para) && /^\p{Ll}/u.test(line)) para = joinHyphenated(para, line);
    // "Anglo-\nSaxon": a capital after the hyphen marks a real compound; keep the hyphen, no space.
    else if (/\p{L}-$/u.test(para) && /^\p{Lu}/u.test(line)) para = para + line;
    else para = `${para} ${line}`;
  }
  flush();
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function cleanupText(text: string, opts: CleanupOptions): string {
  let lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (opts.removeReferences) {
    let cut = -1;
    lines.forEach((l, i) => {
      if (REFERENCE_HEADINGS.test(l.trim()) && i > lines.length * 0.4) cut = i;
    });
    if (cut >= 0) lines = lines.slice(0, cut);
  }
  if (opts.removePageArtifacts) lines = removePageArtifacts(lines);
  let result = lines.join('\n').replace(/\f/g, '\n');
  if (opts.joinLines) result = joinWrappedLines(result);
  if (opts.removeCitations) result = removeCitationMarkers(result);
  return result.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
