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

export function removePageArtifacts(lines: string[]): string[] {
  const counts = new Map<string, number>();
  for (const l of lines) {
    const key = l.trim().replace(/\d+/g, '#');
    if (key.length > 0 && key.length < 80) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const pageMarkers = lines.filter((l) => l.includes('\f')).length;
  const threshold = Math.max(3, Math.floor(pageMarkers * 0.5));
  return lines.filter((l) => {
    const t = l.trim().replace(/\f/g, '');
    if (/^(page\s+|p\.\s*|pág\.\s*|pagina\s+|seite\s+)?\d{1,4}(\s*(of|de|di|von|\/)\s*\d{1,4})?$/i.test(t)) return false;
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
    else if (/\p{Ll}-$/u.test(para) && /^\p{Ll}/u.test(line)) para = para.slice(0, -1) + line;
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
