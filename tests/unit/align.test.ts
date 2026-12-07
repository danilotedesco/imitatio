import { describe, expect, it } from 'vitest';
import {
  autoAlign,
  buildBilingual,
  galeChurch,
  joinRows,
  moveSentence,
  rowsOf,
  splitRow,
  translationByParagraph,
  translationFor,
  validBeads,
  type Bead,
} from '../../src/core/align';
import { hash, mapPosition, parseSections, positionOf, segmentSections, segmentText } from '../../src/core/segment';
import type { ImitatioDoc } from '../../src/core/types';

const FR = [
  'Le samedi matin, je vais au marché avec ma voisine.',
  'Nous achetons des légumes, du fromage et un peu de pain frais.',
  'Les marchands nous saluent toujours avec le sourire, même quand il pleut.',
  "Après les courses, nous prenons un café sur la place de l'église.",
  "C'est mon moment préféré de la semaine.",
];
const EN = [
  'On Saturday mornings I go to the market with my neighbour.',
  'We buy vegetables, cheese and a little fresh bread.',
  'The stallholders always greet us with a smile, even when it rains.',
  'After the shopping, we have a coffee in the church square.',
  'It is my favourite moment of the week.',
];

function doc(text: string, trText: string, lang = 'fr-FR', trLang = 'en-GB'): ImitatioDoc {
  return { id: 'd', title: 'T', text, lang, source: { kind: 'paste' }, translation: { lang: trLang, text: trText }, createdAt: 0, updatedAt: 0 };
}

describe('segment offsets and position mapping', () => {
  const text = `${FR.slice(0, 3).join(' ')}\n\n${FR.slice(3).join(' ')}`;
  it('records character offsets that point at the segment text', () => {
    for (const level of ['phrase', 'sentence', 'paragraph'] as const) {
      const sections = parseSections(text);
      for (const s of segmentSections(sections, level, 'fr-FR')) {
        const para = sections[s.section].paragraphs[s.paragraph];
        expect(para.slice(s.offset!, s.offset! + s.text.length)).toBe(s.text);
      }
    }
  });
  it('maps a phrase to its sentence and paragraph, and back to the same phrase', () => {
    const phrases = segmentText(text, 'phrase', 'fr-FR');
    const sentences = segmentText(text, 'sentence', 'fr-FR');
    const paragraphs = segmentText(text, 'paragraph', 'fr-FR');
    const i = phrases.findIndex((p) => p.text.startsWith('même quand'));
    expect(i).toBeGreaterThan(0);
    const pos = positionOf(phrases[i]);
    expect(sentences[mapPosition(pos, sentences)].text).toBe(FR[2]);
    expect(mapPosition(pos, paragraphs)).toBe(0);
    expect(mapPosition(pos, phrases)).toBe(i);
  });
  it('maps the start of the second paragraph to the first sentence of that paragraph', () => {
    const paragraphs = segmentText(text, 'paragraph', 'fr-FR');
    const sentences = segmentText(text, 'sentence', 'fr-FR');
    expect(sentences[mapPosition(positionOf(paragraphs[1]), sentences)].text).toBe(FR[3]);
  });
  it('keeps segment ids unchanged (stored progress and recordings stay valid)', () => {
    const ids = segmentText('One sentence here. Another one there. One sentence here.', 'sentence', 'en').map((s) => s.id);
    expect(ids).toEqual([hash('One sentence here.'), hash('Another one there.'), `${hash('One sentence here.')}-1`]);
    expect(segmentText('One sentence here.', 'sentence', 'en')[0]).not.toHaveProperty('prompt');
  });
});

describe('Gale–Church alignment', () => {
  it('aligns equal numbers of sentences one to one', () => {
    const b = galeChurch(FR.map((s) => s.length), EN.map((s) => s.length));
    expect(b).toEqual(FR.map(() => [1, 1]));
  });
  it('finds a translation that merges two sentences (2–1)', () => {
    const en = [EN[0], `${EN[1].slice(0, -1)}, and ${EN[2][0].toLowerCase()}${EN[2].slice(1)}`, EN[3], EN[4]];
    const map = buildBilingual(doc(FR.join(' '), en.join(' ')))!;
    expect(map.beads).toEqual([[1, 1], [2, 1], [1, 1], [1, 1]]);
  });
  it('finds a translation that splits one sentence (1–2)', () => {
    const en = [EN[0], EN[1], 'The stallholders always greet us with a smile.', 'They do so even when it rains.', EN[3], EN[4]];
    const map = buildBilingual(doc(FR.join(' '), en.join(' ')))!;
    expect(map.beads).toEqual([[1, 1], [1, 1], [1, 2], [1, 1], [1, 1]]);
  });
  it("handles an added translator's sentence (0–1) and a dropped sentence (1–0)", () => {
    const added = [EN[0], EN[1], '(Translator’s note: a typical French open-air market, held in most towns at least once a week.)', EN[2], EN[3], EN[4]];
    const m1 = buildBilingual(doc(FR.join(' '), added.join(' ')))!;
    expect(m1.beads.some(([t, r]) => t === 0 && r === 1) || m1.beads.some(([t, r]) => t === 1 && r === 2)).toBe(true);
    expect(validBeads(m1.beads, 5, 6)).toBe(true);
    const dropped = [EN[0], EN[2], EN[3], EN[4]];
    const m2 = buildBilingual(doc(FR.join(' '), dropped.join(' ')))!;
    expect(validBeads(m2.beads, 5, 4)).toBe(true);
    // The first and last sentences still pair correctly.
    expect(translationFor(m2, m2.target[0]).text).toBe(EN[0]);
    expect(translationFor(m2, m2.target[4]).text).toBe(EN[4]);
  });
  it('uses matching paragraphs as anchors', () => {
    const fr = `${FR.slice(0, 2).join(' ')}\n\n${FR.slice(2).join(' ')}`;
    const en = `${EN[0]} ${EN[1]}\n\n${EN.slice(2).join(' ')}`;
    const map = buildBilingual(doc(fr, en))!;
    expect(map.beads).toEqual([[1, 1], [1, 1], [1, 1], [1, 1], [1, 1]]);
    expect(translationByParagraph(map).get('0:1')).toEqual([2, 3, 4]);
  });
  it('uses matching chapters as anchors', () => {
    const fr = `# Un\n\n${FR[0]} ${FR[1]}\n\n# Deux\n\n${FR[2]}`;
    const en = `# One\n\n${EN[0]} ${EN[1]}\n\n# Two\n\n${EN[2]}`;
    const b = autoAlign(segmentSections(parseSections(fr), 'sentence', 'fr'), segmentSections(parseSections(en), 'sentence', 'en'));
    expect(b).toEqual([[1, 1], [1, 1], [1, 1]]);
  });
  it('covers both texts completely whatever the counts', () => {
    for (const [n, m] of [[1, 9], [9, 1], [30, 17], [17, 30], [0, 4], [4, 0]]) {
      const t = Array.from({ length: n }, (_, i) => 20 + ((i * 7) % 40));
      const r = Array.from({ length: m }, (_, i) => 25 + ((i * 11) % 35));
      expect(validBeads(galeChurch(t, r), n, m) || (n === 0 && m === 0)).toBe(true);
    }
  });
  it('aligns a long text quickly', () => {
    const t = Array.from({ length: 3000 }, (_, i) => 30 + ((i * 37) % 90));
    const r = t.map((x) => Math.round(x * 1.1));
    const start = performance.now();
    const b = galeChurch(t, r);
    expect(performance.now() - start).toBeLessThan(8000);
    expect(b.every(([a, c]) => a === 1 && c === 1)).toBe(true);
  });
});

describe('translation of a practice segment', () => {
  const fr = `${FR.slice(0, 3).join(' ')}\n\n${FR.slice(3).join(' ')}`;
  const en = `${EN.slice(0, 3).join(' ')}\n\n${EN.slice(3).join(' ')}`;
  const map = buildBilingual(doc(fr, en))!;
  it('gives the aligned sentence at sentence level', () => {
    const s = segmentText(fr, 'sentence', 'fr-FR');
    expect(translationFor(map, s[1])).toMatchObject({ text: EN[1], wider: false });
  });
  it('gives the whole sentence for a phrase and says it is wider', () => {
    const p = segmentText(fr, 'phrase', 'fr-FR').find((x) => x.text.startsWith('même quand'))!;
    expect(translationFor(map, p)).toMatchObject({ text: EN[2], wider: true });
  });
  it('gives every aligned sentence of a paragraph', () => {
    const p = segmentText(fr, 'paragraph', 'fr-FR');
    expect(translationFor(map, p[1]).text).toBe(`${EN[3]} ${EN[4]}`);
    expect(translationFor(map, p[0]).wider).toBe(false);
  });
  it('marks a sentence whose row also holds another sentence as wider', () => {
    const merged = buildBilingual(doc(fr, en), [[2, 1], [1, 2], [2, 2]])!;
    const s = segmentText(fr, 'sentence', 'fr-FR');
    expect(translationFor(merged, s[0])).toMatchObject({ text: EN[0], wider: true });
    expect(translationFor(merged, s[2]).text).toBe(`${EN[1]} ${EN[2]}`);
  });
  it('returns null for a document without a translation (monolingual documents unchanged)', () => {
    expect(buildBilingual({ title: 'x', text: 'Hello.', lang: 'en' })).toBeNull();
    expect(buildBilingual({ title: 'x', text: 'Hello.', lang: 'en', translation: { lang: 'fr', text: '  ' } })).toBeNull();
  });
});

describe('manual correction', () => {
  const beads: Bead[] = [[1, 1], [2, 1], [1, 1]];
  it('joins and splits rows', () => {
    expect(joinRows(beads, 0)).toEqual([[3, 2], [1, 1]]);
    expect(splitRow(beads, 1)).toEqual([[1, 1], [1, 1], [1, 0], [1, 1]]);
    expect(splitRow([[1, 1]], 0)).toEqual([[1, 0], [0, 1]]);
    expect(joinRows(beads, 2)).toBe(beads);
  });
  it('moves sentences across rows and drops empty rows', () => {
    expect(moveSentence(beads, 1, 'ref', 'up')).toEqual([[1, 2], [2, 0], [1, 1]]);
    expect(moveSentence(beads, 0, 'target', 'down')).toEqual([[0, 1], [3, 1], [1, 1]]);
    expect(moveSentence([[1, 1], [0, 1]], 1, 'ref', 'up')).toEqual([[1, 2]]);
    expect(moveSentence(beads, 2, 'ref', 'down')).toEqual([[1, 1], [2, 1], [1, 0], [0, 1]]);
    expect(moveSentence(beads, 0, 'ref', 'up')).toBe(beads);
  });
  it('every edit keeps a valid alignment', () => {
    let b: Bead[] = [[1, 1], [1, 1], [1, 1], [1, 1]];
    const ops = [(x: Bead[]) => joinRows(x, 1), (x: Bead[]) => splitRow(x, 0), (x: Bead[]) => moveSentence(x, 1, 'ref', 'down'), (x: Bead[]) => moveSentence(x, 2, 'target', 'up')];
    for (let i = 0; i < 40; i++) {
      b = ops[i % ops.length](b);
      expect(validBeads(b, 4, 4)).toBe(true);
    }
  });
  it('uses a saved correction only while both texts are unchanged', () => {
    const d = doc(FR.join(' '), EN.join(' '));
    const auto = buildBilingual(d)!;
    const corrected: Bead[] = [[2, 2], [1, 1], [2, 2]];
    const withSaved = { ...d, translation: { ...d.translation!, alignment: { key: auto.key, beads: corrected, updatedAt: 1 } } };
    const m = buildBilingual(withSaved)!;
    expect(m).toMatchObject({ manual: true, stale: false, beads: corrected });
    const edited = { ...withSaved, text: withSaved.text.replace('voisine', 'sœur') };
    expect(buildBilingual(edited)).toMatchObject({ manual: false, stale: true });
    const bad = { ...d, translation: { ...d.translation!, alignment: { key: auto.key, beads: [[9, 9]] as Bead[], updatedAt: 1 } } };
    expect(buildBilingual(bad)).toMatchObject({ manual: false, stale: true });
  });
  it('rows of beads', () => {
    expect(rowsOf([[1, 2], [0, 1], [2, 0]])).toEqual([
      { t0: 0, t1: 1, r0: 0, r1: 2 },
      { t0: 1, t1: 1, r0: 2, r1: 3 },
      { t0: 1, t1: 3, r0: 3, r1: 3 },
    ]);
  });
});
