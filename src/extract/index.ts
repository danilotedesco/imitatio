import type { SourceKind } from '../core/types';
import { PAIR_SEPARATOR } from '../core/segment';

export interface Extracted {
  title: string;
  text: string;
  kind: SourceKind;
  /** Notes shown to the user, e.g. "No text layer found (scanned PDF?)". */
  warnings: string[];
}

export class ExtractionError extends Error {}

export const ACCEPTED_EXTENSIONS = ['.txt', '.md', '.markdown', '.pdf', '.docx', '.epub', '.csv', '.tsv'];

export function kindFromName(name: string): SourceKind | null {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  switch (ext) {
    case 'txt':
      return 'txt';
    case 'md':
    case 'markdown':
      return 'md';
    case 'pdf':
      return 'pdf';
    case 'docx':
      return 'docx';
    case 'epub':
      return 'epub';
    case 'csv':
    case 'tsv':
      return 'csv';
    default:
      return null;
  }
}

function titleFromName(name: string) {
  return name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled';
}

/** Decode text bytes as UTF-8, falling back to Windows-1252 when invalid. */
export function decodeText(buf: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, '');
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
}

/** Markdown → readable plain text, keeping headings as "# " section markers. */
export function markdownToText(md: string): string {
  let inFence = false;
  const lines: string[] = [];
  for (const raw of md.replace(/\r\n?/g, '\n').split('\n')) {
    if (/^\s*(```|~~~)/.test(raw)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    let l = raw;
    const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l);
    if (h) {
      lines.push('', `# ${h[2]}`, '');
      continue;
    }
    if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(l)) {
      lines.push('');
      continue;
    }
    if (/^\s*\|?\s*:?-{3,}/.test(l)) continue; // table separator
    l = l
      .replace(/^\s{0,3}>\s?/, '')
      .replace(/^\s*([-*+]|\d+[.)])\s+/, '')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/(\*|_)(\S.*?\S|\S)\1/g, '$2')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\|/g, ' ');
    lines.push(l);
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * CSV/TSV → prompt/response pairs, preserving the original Imitatio
 * flashcard format (one row = one item). `targetColumn` chooses which column
 * is practised; the other (if any) becomes the prompt.
 */
export async function csvToText(raw: string, targetColumn = 0): Promise<{ text: string; columns: string[]; rows: number }> {
  const Papa = (await import('papaparse')).default;
  const parsed = Papa.parse<string[]>(raw.trim(), { skipEmptyLines: true });
  const data = parsed.data.filter((r) => r.some((c) => c && c.trim()));
  if (data.length === 0) throw new ExtractionError('The CSV file has no rows.');
  const header = data[0];
  const looksLikeHeader = header.every((c) => c.trim().length < 40) && data.length > 1 && header.some((c) => /^(part\d|front|back|english|latin|text|prompt|target|translation|source)$/i.test(c.trim()));
  const rows = looksLikeHeader ? data.slice(1) : data;
  const columns = looksLikeHeader ? header.map((c) => c.trim()) : header.map((_, i) => `Column ${i + 1}`);
  const other = targetColumn === 0 ? 1 : 0;
  const text = rows
    .map((r) => {
      const target = (r[targetColumn] ?? '').trim().replace(/\s+/g, ' ');
      const prompt = (r[other] ?? '').trim().replace(/\s+/g, ' ');
      if (!target) return '';
      return prompt && r.length > 1 ? `${target} ${PAIR_SEPARATOR} ${prompt}` : target;
    })
    .filter(Boolean)
    .join('\n\n');
  return { text, columns, rows: rows.length };
}

export async function extractDocx(buf: ArrayBuffer): Promise<string> {
  const mammoth = (await import('mammoth')).default;
  // Convert to HTML so headings become section markers.
  // The browser build reads `arrayBuffer`; the Node build (unit tests) reads `buffer`.
  const NodeBuffer = (globalThis as { Buffer?: { from(b: ArrayBuffer): unknown } }).Buffer;
  const input = NodeBuffer && typeof window === 'undefined' ? { buffer: NodeBuffer.from(buf) } : { arrayBuffer: buf, ...(NodeBuffer ? { buffer: NodeBuffer.from(buf) } : {}) };
  const { value } = await mammoth.convertToHtml(input as never);
  return htmlToText(value);
}

/** HTML/XHTML → text with "# " headings and blank-line paragraphs. */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, nav, aside, sup.footnote, a.noteref').forEach((n) => n.remove());
  const out: string[] = [];
  const blocks = doc.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,td,div');
  if (blocks.length === 0) return (doc.body.textContent ?? '').trim();
  blocks.forEach((el) => {
    // Avoid double-counting nested blocks: only take leaf-ish blocks.
    if (el.tagName === 'DIV' && el.querySelector('p,h1,h2,h3,h4,h5,h6,li,div,blockquote')) return;
    if (el.tagName !== 'LI' && el.parentElement?.closest('p,li')) return;
    const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    if (/^H[1-6]$/.test(el.tagName)) out.push(`# ${text}`);
    else out.push(text);
  });
  return out.join('\n\n');
}

export async function extractEpub(buf: ArrayBuffer): Promise<{ text: string; title?: string }> {
  const { unzipSync, strFromU8 } = await import('fflate');
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(new Uint8Array(buf));
  } catch {
    throw new ExtractionError('This EPUB file could not be opened (it may be damaged).');
  }
  const container = files['META-INF/container.xml'];
  if (!container) throw new ExtractionError('Not a valid EPUB (missing META-INF/container.xml).');
  const parser = new DOMParser();
  const cdoc = parser.parseFromString(strFromU8(container), 'application/xml');
  const opfPath = cdoc.getElementsByTagName('rootfile')[0]?.getAttribute('full-path');
  if (!opfPath || !files[opfPath]) throw new ExtractionError('Not a valid EPUB (package file not found).');
  const opf = parser.parseFromString(strFromU8(files[opfPath]), 'application/xml');
  const baseDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
  const manifest = new Map<string, { href: string; type: string }>();
  for (const item of Array.from(opf.getElementsByTagName('item'))) {
    manifest.set(item.getAttribute('id') ?? '', { href: item.getAttribute('href') ?? '', type: item.getAttribute('media-type') ?? '' });
  }
  if (Array.from(opf.getElementsByTagName('enc:EncryptedData')).length > 0 || files['META-INF/encryption.xml']) {
    const enc = files['META-INF/encryption.xml'] ? strFromU8(files['META-INF/encryption.xml']) : '';
    if (/EncryptedData/.test(enc) && !/fonts?\//i.test(enc)) throw new ExtractionError('This EPUB is DRM-protected and cannot be read.');
  }
  const title = opf.getElementsByTagName('dc:title')[0]?.textContent?.trim() || undefined;
  const parts: string[] = [];
  for (const ref of Array.from(opf.getElementsByTagName('itemref'))) {
    const item = manifest.get(ref.getAttribute('idref') ?? '');
    if (!item || !/html|xml/.test(item.type)) continue;
    const path = decodeURIComponent(baseDir + item.href).replace(/[^/]+\/\.\.\//g, '');
    const data = files[path];
    if (!data) continue;
    const t = htmlToText(strFromU8(data));
    if (t.trim()) parts.push(t);
  }
  if (parts.length === 0) throw new ExtractionError('No readable text was found in this EPUB.');
  return { text: parts.join('\n\n'), title };
}

export async function extractPdf(buf: ArrayBuffer, onProgress?: (page: number, total: number) => void): Promise<{ text: string; title?: string; emptyPages: number }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  if (typeof window !== 'undefined' && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
  }
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  let pdf;
  try {
    pdf = await task.promise;
  } catch (e) {
    const msg = (e as Error)?.name === 'PasswordException' ? 'This PDF is password-protected.' : 'This PDF could not be opened (it may be damaged).';
    throw new ExtractionError(msg);
  }
  const pages: string[] = [];
  let emptyPages = 0;
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let line = '';
    let lastY: number | null = null;
    let lastGap = 0;
    for (const item of content.items as { str: string; transform: number[]; hasEOL?: boolean; height?: number }[]) {
      if (!('str' in item)) continue;
      const y = item.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 1 && line) {
        // A vertical jump much larger than the line height marks a paragraph break.
        const gap = Math.abs(lastY - y);
        lines.push(line.trimEnd());
        if (lastGap && gap > lastGap * 1.6) lines.push('');
        lastGap = gap;
        line = '';
      }
      line += item.str;
      lastY = y;
      if (item.hasEOL) {
        lines.push(line.trimEnd());
        line = '';
      }
    }
    if (line) lines.push(line.trimEnd());
    const text = lines.join('\n').trim();
    if (!text) emptyPages++;
    pages.push(text);
    onProgress?.(i, pdf.numPages);
  }
  let title: string | undefined;
  try {
    const meta = await pdf.getMetadata();
    title = (meta.info as { Title?: string })?.Title?.trim() || undefined;
  } catch {
    /* metadata is optional */
  }
  await task.destroy();
  return { text: pages.join('\n\f\n'), title, emptyPages };
}

/** Extract text from a user file. Throws ExtractionError with a readable message. */
export async function extractFile(file: File, opts: { csvTargetColumn?: number; onProgress?: (p: number, t: number) => void } = {}): Promise<Extracted> {
  const kind = kindFromName(file.name);
  if (!kind) throw new ExtractionError(`Unsupported file type. Supported: ${ACCEPTED_EXTENSIONS.join(', ')}`);
  if (file.size > 100 * 1024 * 1024) throw new ExtractionError('This file is larger than 100 MB.');
  const buf = await file.arrayBuffer();
  const warnings: string[] = [];
  let title = titleFromName(file.name);
  let text = '';
  switch (kind) {
    case 'txt':
      text = decodeText(buf);
      break;
    case 'md':
      text = markdownToText(decodeText(buf));
      break;
    case 'csv': {
      const r = await csvToText(decodeText(buf), opts.csvTargetColumn ?? 0);
      text = r.text;
      warnings.push(`${r.rows} rows imported as prompt/response pairs (practised column: ${r.columns[opts.csvTargetColumn ?? 0] ?? 'first'}).`);
      break;
    }
    case 'docx':
      try {
        text = await extractDocx(buf);
      } catch {
        throw new ExtractionError('This Word document could not be read. Only .docx (not .doc) is supported.');
      }
      break;
    case 'epub': {
      const r = await extractEpub(buf);
      text = r.text;
      if (r.title) title = r.title;
      break;
    }
    case 'pdf': {
      const r = await extractPdf(buf, opts.onProgress);
      text = r.text;
      if (r.title && r.title.length > 3) title = r.title;
      if (r.emptyPages > 0) warnings.push(`${r.emptyPages} page(s) had no text layer (scanned images are not read yet).`);
      break;
    }
  }
  if (!text.trim()) {
    throw new ExtractionError(kind === 'pdf' ? 'No text was found. This PDF is probably a scanned image; text recognition (OCR) is not available yet.' : 'No text was found in this file.');
  }
  return { title, text, kind, warnings };
}
