import { describe, expect, it } from 'vitest';
import { parseSections, segmentText, splitPhrases, splitSentences } from '../../src/core/segment';
import { cleanupText, DEFAULT_CLEANUP, removeCitationMarkers } from '../../src/core/cleanup';
import { computeWaitMs } from '../../src/core/timing';
import { guessLanguage } from '../../src/core/languages';

describe('splitSentences', () => {
  it('splits simple English sentences', () => {
    expect(splitSentences('Hello there. How are you? I am fine!', 'en')).toEqual(['Hello there.', 'How are you?', 'I am fine!']);
  });
  it('keeps abbreviations and initials together', () => {
    expect(splitSentences('Dr. Smith met J. R. R. Tolkien in Oxford. They talked, e.g. about Mr. Jones.', 'en-GB')).toEqual([
      'Dr. Smith met J. R. R. Tolkien in Oxford.',
      'They talked, e.g. about Mr. Jones.',
    ]);
  });
  it('handles quotes after the full stop', () => {
    expect(splitSentences('He said "Stop." Then he left.', 'en')).toEqual(['He said "Stop."', 'Then he left.']);
  });
  it('handles Spanish inverted marks and abbreviations', () => {
    expect(splitSentences('La Sra. García llegó. ¿Dónde está? ¡Aquí!', 'es-ES')).toEqual(['La Sra. García llegó.', '¿Dónde está?', '¡Aquí!']);
  });
  it('handles Portuguese abbreviations', () => {
    expect(splitSentences('O Dr. Silva chegou. A Profa. Ana também.', 'pt-BR')).toEqual(['O Dr. Silva chegou.', 'A Profa. Ana também.']);
  });
  it('does not split German ordinals', () => {
    expect(splitSentences('Am 3. Oktober feiern wir. Das ist schön.', 'de-DE')).toEqual(['Am 3. Oktober feiern wir.', 'Das ist schön.']);
  });
  it('does not split decimals or lowercase continuations', () => {
    expect(splitSentences('It costs 3.50 euros... and more. Next one.', 'en')).toEqual(['It costs 3.50 euros... and more.', 'Next one.']);
  });
  it('handles Latin', () => {
    expect(splitSentences('Gallia est omnis divisa in partes tres. Quarum unam incolunt Belgae.', 'la')).toEqual([
      'Gallia est omnis divisa in partes tres.',
      'Quarum unam incolunt Belgae.',
    ]);
  });
});

describe('splitPhrases', () => {
  it('splits at clause punctuation and merges tiny pieces', () => {
    expect(splitPhrases('When the sun rose over the hills, the farmers went to work; nobody, however, complained.')).toEqual([
      'When the sun rose over the hills,',
      'the farmers went to work;',
      'nobody, however, complained.',
    ]);
  });
  it('leaves short sentences intact', () => {
    expect(splitPhrases('Yes, indeed.')).toEqual(['Yes, indeed.']);
  });
});

describe('parseSections / segmentText', () => {
  const text = 'Intro paragraph one. Second sentence.\n\n# Chapter 1\nFirst line\nwrapped line.\n\nAnother paragraph.\n\n# Chapter 2\nCasa || House';
  it('parses headings and paragraphs', () => {
    const s = parseSections(text);
    expect(s.map((x) => x.title)).toEqual(['', 'Chapter 1', 'Chapter 2']);
    expect(s[1].paragraphs).toEqual(['First line wrapped line.', 'Another paragraph.']);
  });
  it('segments at each level', () => {
    expect(segmentText(text, 'paragraph', 'en').map((s) => s.text)).toEqual([
      'Intro paragraph one. Second sentence.',
      'First line wrapped line.',
      'Another paragraph.',
      'Casa',
    ]);
    const sentences = segmentText(text, 'sentence', 'en');
    expect(sentences).toHaveLength(5);
    expect(sentences[4]).toMatchObject({ text: 'Casa', prompt: 'House', section: 2 });
  });
  it('produces stable, unique ids', () => {
    const a = segmentText('Same. Same. Other.', 'sentence', 'en');
    expect(new Set(a.map((s) => s.id)).size).toBe(3);
    expect(segmentText('Same. Same. Other.', 'sentence', 'en').map((s) => s.id)).toEqual(a.map((s) => s.id));
  });
  it('handles empty text', () => {
    expect(segmentText('', 'sentence', 'en')).toEqual([]);
  });
});

describe('cleanup', () => {
  it('joins wrapped lines and hyphenation', () => {
    expect(cleanupText('This is a para-\ngraph that was\nwrapped.\n\nNext.', DEFAULT_CLEANUP)).toBe('This is a paragraph that was wrapped.\n\nNext.');
  });
  it('removes page numbers', () => {
    expect(cleanupText('Text here.\n12\nMore text.', DEFAULT_CLEANUP)).toBe('Text here. More text.');
  });
  it('removes repeated running headers across pages', () => {
    const bodies = ['Cats sleep a lot.', 'Dogs bark at night.', 'Birds sing early.', 'Fish swim slowly.'];
    const page = (n: number) => `Journal of Things 2024\n${bodies[n - 1]}\n${n}\n\f`;
    const out = cleanupText([1, 2, 3, 4].map(page).join(''), DEFAULT_CLEANUP);
    expect(out).not.toContain('Journal of Things');
    expect(out).toContain('Birds sing early.');
  });
  it('removes citation markers', () => {
    expect(removeCitationMarkers('As shown [12], this works (Smith, 2020; Jones et al., 2019).')).toBe('As shown, this works.');
  });
  it('drops a final references section when asked', () => {
    const text = 'A.\n\nB.\n\nC.\n\nReferences\nSmith 2020.';
    expect(cleanupText(text, { ...DEFAULT_CLEANUP, removeReferences: true })).toBe('A.\n\nB.\n\nC.');
  });
});

describe('computeWaitMs', () => {
  const w = { mode: 'proportional' as const, fixedSeconds: 3, multiplier: 1.5, prepSeconds: 0, minSeconds: 1, maxSeconds: 10 };
  it('proportional', () => {
    expect(computeWaitMs(2000, w)).toBe(3000);
    expect(computeWaitMs(100, w)).toBe(1000);
    expect(computeWaitMs(20_000, w)).toBe(10_000);
  });
  it('fixed and manual', () => {
    expect(computeWaitMs(2000, { ...w, mode: 'fixed' })).toBe(3000);
    expect(computeWaitMs(2000, { ...w, mode: 'manual' })).toBeNull();
  });
});

describe('guessLanguage', () => {
  it('guesses common languages', () => {
    expect(guessLanguage('The cat is on the table and it is happy with the food.')).toBe('en');
    expect(guessLanguage('O gato está na mesa e não quer sair para a rua com você.')).toBe('pt');
    expect(guessLanguage('Der Hund ist nicht im Haus und die Katze auch nicht.')).toBe('de');
  });
});
