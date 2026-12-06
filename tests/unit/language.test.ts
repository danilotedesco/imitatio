// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { segmentText, splitSentences } from '../../src/core/segment';
import { cleanupText, DEFAULT_CLEANUP, joinWrappedLines } from '../../src/core/cleanup';
import { htmlToText, markdownToText } from '../../src/extract';

describe('sentence segmentation across the supported languages', () => {
  it('French: apostrophes, M., decimal comma, guillemets with French spacing', () => {
    expect(splitSentences("L'homme est arrivé à 8 h 30. M. Dupont l'attendait. « Bonjour ! » dit-il. Il avait 3,5 euros.", 'fr-FR')).toEqual([
      "L'homme est arrivé à 8 h 30.",
      "M. Dupont l'attendait.",
      '« Bonjour ! » dit-il.',
      'Il avait 3,5 euros.',
    ]);
    expect(splitSentences('« Bonjour ! » Il partit.', 'fr-FR')).toEqual(['« Bonjour ! »', 'Il partit.']);
  });
  it('Italian: elision and decimal point', () => {
    expect(splitSentences("Ho pagato 3.50 euro. Il sig. Rossi è arrivato. Dov'è l'albergo? È lì.", 'it-IT')).toEqual([
      'Ho pagato 3.50 euro.',
      'Il sig. Rossi è arrivato.',
      "Dov'è l'albergo?",
      'È lì.',
    ]);
  });
  it('Spanish: dialogue dashes keep speech tags with their line', () => {
    expect(splitSentences('—¿Vienes? —preguntó ella. —Sí, ya voy. El Sr. García tiene 2.500 libros.', 'es-ES')).toEqual([
      '—¿Vienes? —preguntó ella.',
      '—Sí, ya voy.',
      'El Sr. García tiene 2.500 libros.',
    ]);
  });
  it('Portuguese: quotes and currency', () => {
    expect(splitSentences('O Dr. Silva chegou às 10h. Ele disse: "Vamos!" E fomos. Custou R$ 3,50.', 'pt-BR')).toEqual([
      'O Dr. Silva chegou às 10h.',
      'Ele disse: "Vamos!"',
      'E fomos.',
      'Custou R$ 3,50.',
    ]);
  });
  it('German: „…“ quotes, ca., ordinals', () => {
    expect(splitSentences('Am 3. Oktober ist Feiertag. Das kostet ca. 5 Euro. Er sagte: „Komm her!“ Dann ging er.', 'de-DE')).toEqual([
      'Am 3. Oktober ist Feiertag.',
      'Das kostet ca. 5 Euro.',
      'Er sagte: „Komm her!“',
      'Dann ging er.',
    ]);
  });
  it('English: list enumerators, percentages, initials', () => {
    expect(splitSentences('1. First item. 2. Second item.', 'en-US')).toEqual(['1. First item.', '2. Second item.']);
    expect(splitSentences('The U.S. economy grew 2.5% in 2020. See p. 45 for details.', 'en-US')).toEqual(['The U.S. economy grew 2.5% in 2020.', 'See p. 45 for details.']);
  });
  it('Latin: praenomen abbreviations', () => {
    expect(splitSentences('C. Iulius Caesar scripsit. Quid agis?', 'la')).toEqual(['C. Iulius Caesar scripsit.', 'Quid agis?']);
  });
  it('keeps Unicode text intact (no characters lost)', () => {
    const t = 'Ça va très bien. Größe und Maß. Ação, coração. Niño año.';
    expect(splitSentences(t, 'fr').join(' ')).toBe(t);
  });
  it('mixed-language paragraphs are segmented with the document language rules only', () => {
    // Documented limitation: one language per document. Text is never dropped.
    const t = 'I said: «Ciao, come stai?» Then I left.';
    expect(segmentText(t, 'sentence', 'en-US').map((s) => s.text).join(' ')).toBe(t);
  });
});

describe('clean-up does not silently remove meaningful text', () => {
  it('keeps a number that stands as its own paragraph', () => {
    expect(cleanupText('Chapter 1\n\n1984\n\nThe year was 1984.', DEFAULT_CLEANUP)).toBe('Chapter 1\n\n1984\n\nThe year was 1984.');
  });
  it('removes labelled page numbers anywhere and bare numbers at PDF page edges', () => {
    expect(cleanupText('A sentence.\n\nPage 3 of 10\n\nAnother.', DEFAULT_CLEANUP)).toBe('A sentence.\n\nAnother.');
    expect(cleanupText('First page text.\n7\n\fSecond page text.', DEFAULT_CLEANUP)).toBe('First page text.\n\nSecond page text.'); // page break → paragraph break
  });
  it('keeps real hyphenated compounds and capitalised compounds', () => {
    expect(joinWrappedLines('The well-known author was well-\nknown here.')).toBe('The well-known author was well-known here.');
    expect(joinWrappedLines('The Anglo-\nSaxon period.')).toBe('The Anglo-Saxon period.');
    expect(joinWrappedLines('A para-\ngraph.')).toBe('A paragraph.');
  });
  it('without clean-up options the text is unchanged except whitespace normalisation', () => {
    const t = 'Line one\nline two [3] (Smith, 2020).\n\n12';
    expect(cleanupText(t, { joinLines: false, removeCitations: false, removePageArtifacts: false, removeReferences: false })).toBe(t);
  });
});

describe('imported content cannot inject markup or scripts', () => {
  it('HTML (EPUB/DOCX) is reduced to plain text; scripts and handlers are dropped', () => {
    const out = htmlToText('<h1>Title</h1><p>Hello <img src=x onerror="alert(1)"> world.</p><script>alert(2)</script><p onclick="x()">Bye.</p>');
    expect(out).toBe('# Title\n\nHello world.\n\nBye.');
    expect(out).not.toMatch(/<|alert/);
  });
  it('Markdown tags are stripped', () => {
    expect(markdownToText('Hi <script>alert(1)</script> **there**')).not.toContain('<script>');
  });
  it('text that looks like HTML stays literal text in segments (rendered by React as text)', () => {
    const segs = segmentText('<b>Bold?</b> Not really. Next.', 'sentence', 'en');
    expect(segs.map((s) => s.text)).toEqual(['<b>Bold?</b> Not really.', 'Next.']);
  });
});

describe('large documents', () => {
  it('segments a ~1 MB text in reasonable time', () => {
    const para = 'This is a fairly ordinary sentence with some words in it. Dr. Smith said it again, e.g. twice! Did he? Yes.';
    const text = Array.from({ length: 9000 }, (_, i) => (i % 50 === 0 ? `# Chapter ${i / 50}\n\n${para}` : para)).join('\n\n');
    expect(text.length).toBeGreaterThan(900_000);
    const t0 = performance.now();
    const segs = segmentText(text, 'sentence', 'en');
    const ms = performance.now() - t0;
    expect(segs.length).toBe(9000 * 4);
    expect(new Set(segs.map((s) => s.id)).size).toBe(segs.length);
    // Generous bound: catches pathological (quadratic) behaviour, not micro-performance.
    expect(ms).toBeLessThan(5000);
  });
});
