import { describe, expect, it } from 'vitest';
import { buildBilingual, remapAlignment, rowsOf, rowStatuses, storedAlignment, translationFor, type Bead, type BilingualMap } from '../../src/core/align';
import { isUnicased, lineSegments, parseSections, segmentSections, splitSentences } from '../../src/core/segment';
import type { DocTranslation } from '../../src/core/types';
import { PASSAGES, type Passage } from './fixtures/bilingual-passages';

const mapOf = (p: Pick<Passage, 'text' | 'lang' | 'translation' | 'trLang'>, extra: Partial<DocTranslation> = {}): BilingualMap =>
  buildBilingual({ text: p.text, lang: p.lang, title: 't', translation: { lang: p.trLang, text: p.translation, ...extra } })!;

const sameRow = (a: { t0: number; t1: number; r0: number; r1: number }, b: typeof a) => a.t0 === b.t0 && a.t1 === b.t1 && a.r0 === b.r0 && a.r1 === b.r1;

/** Practice sentences whose shown translation is exactly the right one. */
function sentenceAccuracy(beads: Bead[], expected: Bead[]): number {
  const refOf = (b: Bead[]) => rowsOf(b).flatMap((r) => Array.from({ length: r.t1 - r.t0 }, () => `${r.r0}-${r.r1}`));
  const a = refOf(beads);
  const e = refOf(expected);
  return a.filter((x, i) => x === e[i]).length / e.length;
}

describe('realistic passages: omitted, combined and divided sentences', () => {
  /**
   * Measured result of the automatic alignment on these passages (see KNOWN_ISSUES).
   * The length-based method cannot tell an omitted sentence from a sentence that
   * was combined with its neighbour, and a division next to a combination can
   * look like plain one-to-one rows. These numbers guard against regressions;
   * they are not a claim of accuracy in general.
   */
  const MEASURED: Record<string, number> = {
    'French → English': 7 / 9,
    'French → Portuguese': 7 / 8,
    'Spanish → English': 5 / 8,
    'Italian → English': 6 / 8,
  };

  for (const p of PASSAGES) {
    describe(p.name, () => {
      const map = mapOf(p);
      it('splits both texts into the expected sentences', () => {
        expect(map.target.length).toBe(p.expected.reduce((n, b) => n + b[0], 0));
        expect(map.ref.length).toBe(p.expected.reduce((n, b) => n + b[1], 0));
      });
      it('aligns at least as well as measured; the one-to-one parts are right', () => {
        const acc = sentenceAccuracy(map.beads, p.expected);
        expect(acc).toBeGreaterThanOrEqual(MEASURED[p.name] - 1e-9);
        // The first sentence and the last sentence are always paired correctly.
        expect(map.rows[0]).toEqual(rowsOf(p.expected)[0]);
        expect(map.rows.at(-1)).toEqual(rowsOf(p.expected).at(-1));
      });
      it('every wrong row is marked approximate or unmatched, never presented as exact', () => {
        const expected = rowsOf(p.expected);
        const status = rowStatuses(map);
        map.rows.forEach((row, i) => {
          if (!expected.some((e) => sameRow(e, row))) expect(['approximate', 'unmatched']).toContain(status[i]);
        });
        // No automatic row is ever "confirmed".
        expect(status).not.toContain('confirmed');
      });
      it('the learner can correct it; the correction is used and shown as confirmed', () => {
        const fixed = mapOf(p, { alignment: storedAlignment(map, p.expected, p.expected.map(() => true)) });
        expect(fixed.manual).toBe(true);
        expect(fixed.beads).toEqual(p.expected);
        expect(rowStatuses(fixed).every((s) => s === 'confirmed')).toBe(true);
        // The omitted sentence has no translation, and says so.
        const omitted = rowsOf(p.expected).find((r) => r.r1 === r.r0)!;
        expect(translationFor(fixed, fixed.target[omitted.t0])).toMatchObject({ text: '', status: 'unmatched' });
      });
    });
  }
});

describe('a corrected alignment survives edits to either text', () => {
  const p = PASSAGES[0];
  const corrected = (q: Passage = p) => {
    const m = mapOf(q);
    return storedAlignment(m, q.expected, q.expected.map(() => true));
  };

  it('an edited practice sentence: every other row is kept and stays confirmed', () => {
    const alignment = corrected();
    const edited = { ...p, text: p.text.replace('Il faisait chaud.', 'Il faisait vraiment chaud.') };
    const m = mapOf(edited, { alignment });
    expect(m.manual).toBe(true);
    expect(m.remapped).toBe(true);
    expect(m.stale).toBe(false);
    // The 2–1 row that held the edited sentence is aligned again and is not confirmed; the rest are.
    const status = rowStatuses(m);
    expect(status.filter((s) => s !== 'confirmed').length).toBeLessThanOrEqual(2);
    expect(status.filter((s) => s === 'confirmed').length).toBeGreaterThanOrEqual(p.expected.length - 1);
    // The omitted sentence is still recognised as omitted (a confirmed 1–0 row).
    const facteur = m.target.findIndex((s) => s.text.startsWith('Le facteur'));
    expect(translationFor(m, m.target[facteur])).toMatchObject({ text: '', status: 'unmatched' });
  });

  it('an edited translation sentence, an added sentence and a removed sentence', () => {
    const alignment = corrected();
    const tr = p.translation
      .replace('Her house stood', 'Her old house stood')
      .replace('I have never forgotten those summers.', 'I have never forgotten those summers. They were the happiest of my life.')
      .replace('In the afternoon we played in the shade of the big plane tree, on the church square. ', '');
    const m = mapOf({ ...p, translation: tr }, { alignment });
    expect(m.manual).toBe(true);
    expect(m.target.length).toBe(9);
    // The rows not touched by the edits are still the learner's.
    const divided = m.rows.findIndex((r) => r.t1 - r.t0 === 1 && r.r1 - r.r0 === 2);
    expect(divided).toBeGreaterThan(-1);
    expect(rowStatuses(m)[divided]).toBe('confirmed');
    // The sentence whose translation was removed is now unmatched or approximate, not confirmed.
    const plane = m.target.findIndex((s) => s.text.startsWith("L'après-midi"));
    expect(translationFor(m, m.target[plane]).status).not.toBe('confirmed');
  });

  it('remapping never loses sentences and keeps rows in order', () => {
    const alignment = corrected();
    const shuffled = { ...p, text: p.text.replace("Je n'ai jamais oublié ces étés-là.", '') + " Je n'ai jamais oublié ces étés-là. C'était le bonheur." };
    const m = mapOf(shuffled, { alignment });
    const r = remapAlignment(alignment, m.target, m.ref)!;
    expect(r.beads.reduce((n, b) => n + b[0], 0)).toBe(m.target.length);
    expect(r.beads.reduce((n, b) => n + b[1], 0)).toBe(m.ref.length);
  });

  it('a corrected alignment from before 0.3 (no sentence ids) is used while the texts are unchanged', () => {
    const m = mapOf(p);
    const legacy = { key: m.key, beads: p.expected, updatedAt: 1 };
    const kept = mapOf(p, { alignment: legacy });
    expect(kept.manual).toBe(true);
    expect(rowStatuses(kept).every((s) => s === 'confirmed')).toBe(true);
    // …and after an edit it cannot be carried over, so it is reported as stale.
    const after = mapOf({ ...p, text: p.text.replace('Très chaud.', 'Vraiment très chaud.') }, { alignment: legacy });
    expect(after.stale).toBe(true);
    expect(after.manual).toBe(false);
  });
});

describe('long texts with chapters', () => {
  // 40 chapters built from the four passages; chapter 17 has a sentence that the translation omits differently.
  const chapters = Array.from({ length: 40 }, (_, i) => PASSAGES[i % 4]);
  const text = chapters.map((p, i) => `# Chapitre ${i + 1}\n\n${p.text}`).join('\n\n');
  const translation = chapters.map((p, i) => `# Chapter ${i + 1}\n\n${p.translation}`).join('\n\n');

  it('aligns chapter by chapter: an error never spreads to the next chapter', () => {
    const t0 = performance.now();
    const m = buildBilingual({ text, lang: 'fr-FR', title: 'Long', translation: { lang: 'en-GB', text: translation } })!;
    expect(performance.now() - t0).toBeLessThan(5000);
    expect(m.target.length).toBe(chapters.reduce((n, p) => n + p.expected.reduce((a, b) => a + b[0], 0), 0));
    // Every chapter starts with a row that begins on both sides at the chapter's first sentence.
    let t = 0;
    let r = 0;
    for (const p of chapters) {
      expect(m.rows.some((row) => row.t0 === t && row.r0 === r)).toBe(true);
      t += p.expected.reduce((a, b) => a + b[0], 0);
      r += p.expected.reduce((a, b) => a + b[1], 0);
    }
  });

  it('a correction in one chapter survives an edit in another chapter', () => {
    const doc = { text, lang: 'fr-FR', title: 'Long', translation: { lang: 'en-GB', text: translation } as DocTranslation };
    const m = buildBilingual(doc)!;
    const expected = chapters.flatMap((p) => p.expected);
    const alignment = storedAlignment(m, expected, expected.map(() => true));
    const edited = { ...doc, text: text.replace('# Chapitre 32\n\nOgni domenica', '# Chapitre 32\n\nOgni santa domenica'), translation: { ...doc.translation, alignment } };
    const after = buildBilingual(edited)!;
    expect(after.remapped).toBe(true);
    const status = rowStatuses(after);
    expect(status.filter((s) => s === 'confirmed').length).toBeGreaterThanOrEqual(expected.length - 2);
    // Chapter 1 still uses the learner's 1–2 row.
    expect(after.beads.slice(0, 8)).toEqual(PASSAGES[0].expected);
  });
});

describe('translations in other writing systems', () => {
  it('detects scripts without capital letters', () => {
    expect(isUnicased('我们去市场。')).toBe(true);
    expect(isUnicased('ذهبنا إلى السوق.')).toBe(true);
    expect(isUnicased('We went to the market.')).toBe(false);
    expect(isUnicased('Мы пошли на рынок.')).toBe(false); // Cyrillic has capitals
  });

  it('splits Chinese and Japanese at full-width marks, without spaces', () => {
    expect(splitSentences('我每个星期六去市场。我们买蔬菜和面包！你呢？', 'zh-Hans')).toEqual(['我每个星期六去市场。', '我们买蔬菜和面包！', '你呢？']);
    expect(splitSentences('毎週土曜日に市場へ行きます。「いいね」と彼は言った。', 'ja')).toEqual(['毎週土曜日に市場へ行きます。', '「いいね」と彼は言った。']);
  });

  it('splits Arabic, Persian, Hindi and Hebrew at their sentence marks', () => {
    expect(splitSentences('ذهبت إلى السوق. اشتريت الخبز؟ نعم.', 'ar')).toEqual(['ذهبت إلى السوق.', 'اشتريت الخبز؟', 'نعم.']);
    expect(splitSentences('मैं बाज़ार गया। मैंने रोटी खरीदी।', 'hi')).toEqual(['मैं बाज़ार गया।', 'मैंने रोटी खरीदी।']);
    expect(splitSentences('הלכתי לשוק. קניתי לחם.', 'he')).toEqual(['הלכתי לשוק.', 'קניתי לחם.']);
    expect(splitSentences('قیمت ۳.۵ دلار است. خوب است.', 'fa')).toEqual(['قیمت ۳.۵ دلار است.', 'خوب است.']);
  });

  it('cased languages are split exactly as before', () => {
    expect(splitSentences('Dr. Smith arrived. He sat down.', 'en')).toEqual(['Dr. Smith arrived.', 'He sat down.']);
  });

  it('one sentence per line, for Thai and other texts without sentence marks', () => {
    const thai = '# บทที่ 1\nฉันไปตลาดทุกวันเสาร์\nเราซื้อผักและขนมปัง\n\nหลังจากนั้นเราดื่มกาแฟ';
    const segs = lineSegments(thai);
    expect(segs.map((s) => s.text)).toEqual(['ฉันไปตลาดทุกวันเสาร์', 'เราซื้อผักและขนมปัง', 'หลังจากนั้นเราดื่มกาแฟ']);
    expect(segs.map((s) => s.paragraph)).toEqual([0, 0, 1]);
    // By punctuation the whole paragraph would be one sentence.
    expect(segmentSections(parseSections(thai, ''), 'sentence', 'th')).toHaveLength(2);
    const m = buildBilingual({
      text: 'I go to the market every Saturday. We buy vegetables and bread.\n\nAfterwards we drink coffee.',
      lang: 'en-GB',
      title: 't',
      translation: { lang: 'th', text: thai, split: 'lines' },
    })!;
    expect(m.beads).toEqual([[1, 1], [1, 1], [1, 1]]);
  });

  it('a Chinese translation aligns although it is much shorter in characters', () => {
    const m = buildBilingual({
      text: 'Every Saturday morning I go to the market with my neighbour. We buy vegetables, cheese and some fresh bread. The stallholders always greet us with a smile. Afterwards we have a coffee in the square.',
      lang: 'en-GB',
      title: 't',
      translation: { lang: 'zh-Hans', text: '每个星期六早上，我和邻居一起去市场。我们买蔬菜、奶酪和一些新鲜的面包。摊主们总是微笑着和我们打招呼。之后，我们在广场上喝杯咖啡。' },
    })!;
    expect(m.ref).toHaveLength(4);
    expect(m.beads).toEqual([[1, 1], [1, 1], [1, 1], [1, 1]]);
  });
});
