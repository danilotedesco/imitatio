// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { csvToText, decodeText, extractFile, ExtractionError, kindFromName, markdownToText } from '../../src/extract';
import { cleanupText, DEFAULT_CLEANUP } from '../../src/core/cleanup';
import { parseSections, segmentText } from '../../src/core/segment';

const fx = (name: string) => readFileSync(`${process.cwd()}/tests/fixtures/${name}`);
const file = (name: string, data: Uint8Array | string) => new File([data as BlobPart], name);

describe('file type detection', () => {
  it('maps extensions', () => {
    expect(kindFromName('a.PDF')).toBe('pdf');
    expect(kindFromName('notes.markdown')).toBe('md');
    expect(kindFromName('list.tsv')).toBe('csv');
    expect(kindFromName('x.doc')).toBeNull();
  });
  it('rejects unsupported files with a clear message', async () => {
    await expect(extractFile(file('x.doc', 'abc'))).rejects.toBeInstanceOf(ExtractionError);
  });
});

describe('text decoding', () => {
  it('reads UTF-8 with BOM and falls back to Windows-1252', () => {
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x63, 0x61, 0x66, 0xc3, 0xa9]).buffer)).toBe('café');
    expect(decodeText(new Uint8Array([0x63, 0x61, 0x66, 0xe9]).buffer)).toBe('café');
  });
});

describe('TXT / Markdown', () => {
  it('imports plain text', async () => {
    const r = await extractFile(file('My_story.txt', 'Hello world.\n\nSecond.'));
    expect(r).toMatchObject({ title: 'My story', kind: 'txt', text: 'Hello world.\n\nSecond.' });
  });
  it('strips markdown syntax and keeps headings', () => {
    const t = markdownToText(fx('sample.md').toString());
    expect(t).toContain('# Notes');
    expect(t).toContain('This is bold and a link.');
    expect(t).toContain('item one');
    expect(t).not.toContain('code');
  });
});

describe('CSV (original Imitatio flashcards)', () => {
  it('turns rows into prompt/response pairs', async () => {
    const r = await csvToText(fx('sample.csv').toString(), 0);
    expect(r.rows).toBe(2);
    expect(r.columns).toEqual(['part1', 'part2']);
    const segs = segmentText(r.text, 'sentence', 'la');
    expect(segs[0]).toMatchObject({ text: 'amo, amare, amavi, amatum', prompt: 'to love' });
    expect(segs[1]).toMatchObject({ text: 'puella', prompt: 'girl' });
  });
  it('can practise the second column instead', async () => {
    const r = await csvToText(fx('sample.csv').toString(), 1);
    expect(segmentText(r.text, 'sentence', 'en')[0]).toMatchObject({ text: 'to love', prompt: 'amo, amare, amavi, amatum' });
  });
});

describe('DOCX', () => {
  it('extracts paragraphs and headings', async () => {
    const r = await extractFile(file('ata.docx', new Uint8Array(fx('sample.docx'))));
    const sections = parseSections(r.text);
    expect(sections.map((s) => s.title)).toEqual(['Capítulo Um', 'Capítulo Dois']);
    expect(segmentText(r.text, 'sentence', 'pt-BR').map((s) => s.text)).toEqual([
      'O Dr. Silva chegou cedo.',
      'Ele trouxe café para todos.',
      'A reunião começou às nove horas.',
      'Depois, todos foram almoçar.',
    ]);
  });
});

describe('EPUB', () => {
  function makeEpub(extra: Record<string, Uint8Array> = {}) {
    return zipSync({
      mimetype: strToU8('application/epub+zip'),
      'META-INF/container.xml': strToU8('<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
      'OEBPS/content.opf': strToU8('<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Le Petit Livre</dc:title></metadata><manifest><item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>'),
      'OEBPS/text/ch1.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Chapitre 1</h1><p>Bonjour. Comment allez-vous ?</p></body></html>'),
      'OEBPS/text/ch2.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><h2>Chapitre 2</h2><p>Très bien, merci.</p></body></html>'),
      ...extra,
    });
  }
  it('reads spine order, title and chapters', async () => {
    const r = await extractFile(file('book.epub', makeEpub()));
    expect(r.title).toBe('Le Petit Livre');
    expect(parseSections(r.text).map((s) => s.title)).toEqual(['Chapitre 1', 'Chapitre 2']);
    expect(r.text).toContain('Très bien, merci.');
  });
  it('rejects damaged files clearly', async () => {
    await expect(extractFile(file('bad.epub', 'not a zip'))).rejects.toThrow(/could not be opened/);
  });
});

describe('PDF', () => {
  it('extracts text with page breaks and cleans it up', async () => {
    const r = await extractFile(file('paper.pdf', new Uint8Array(fx('sample.pdf'))));
    expect(r.kind).toBe('pdf');
    const clean = cleanupText(r.text, { ...DEFAULT_CLEANUP, removeCitations: true });
    expect(clean).toContain('Shadowing is a technique in which learners repeat speech immediately after hearing it.');
    expect(clean).toContain('The second page continues the discussion.');
    expect(clean).not.toContain('[1]');
    expect(clean).not.toContain('(Smith, 2020)');
    const segs = segmentText(clean, 'sentence', 'en');
    expect(segs.some((s) => s.text === 'The method is simple and effective.')).toBe(true);
  }, 30000);
});
