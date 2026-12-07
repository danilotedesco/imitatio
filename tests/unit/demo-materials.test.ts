import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSections, segmentText, splitSentences } from '../../src/core/segment';
import { baseLang, guessLanguage } from '../../src/core/languages';

/**
 * Segmentation of the multilingual demonstration texts in demo/texts/.
 * These are the same files a human tester imports (see demo/README.md), so the
 * automated expectations and the manual checks refer to identical material.
 */
const DIR = join(__dirname, '../../demo/texts');
const files = readdirSync(DIR).filter((f) => f.endsWith('.md'));
const read = (lang: string) => readFileSync(join(DIR, `${lang}.md`), 'utf8');
const sentences = (lang: string) => parseSections(read(lang)).flatMap((s) => s.paragraphs.flatMap((p) => splitSentences(p, lang)));

describe('demo materials: structure', () => {
  it('covers every supported language option', () => {
    expect(files.map((f) => f.replace('.md', '')).sort()).toEqual(['de-DE', 'en-GB', 'en-US', 'es-ES', 'es-MX', 'fr-FR', 'it-IT', 'la', 'pt-BR', 'pt-PT']);
  });

  for (const f of files) {
    const lang = f.replace('.md', '');
    it(`${lang}: seven sections, language recognised, no empty segments at any unit`, () => {
      const text = read(lang);
      const sections = parseSections(text);
      expect(sections).toHaveLength(7);
      expect(sections.every((s) => s.title && s.paragraphs.length > 0)).toBe(true);
      expect(guessLanguage(text)).toBe(baseLang(lang));
      for (const level of ['phrase', 'sentence', 'paragraph'] as const) {
        const segs = segmentText(text, level, lang);
        expect(segs.length).toBeGreaterThan(0);
        expect(segs.every((s) => s.text.trim().length > 0)).toBe(true);
        expect(new Set(segs.map((s) => s.id)).size).toBe(segs.length);
      }
      // Every sentence ends with sentence punctuation (possibly followed by closing quotes or brackets).
      for (const s of sentences(lang)) expect(s, `${lang}: ${s}`).toMatch(/[.!?…]["'”’»“›)]*\s?[»›]?$/u);
    });
  }
});

/** Sentences that must come out exactly as written (abbreviations, numbers, dialogue). */
const EXPECTED: Record<string, string[]> = {
  'en-US': [
    "Dr. Rivera's office is at 1250 Oak St., Suite 4B.",
    'The appointment is on Jan. 15 at 9:30 a.m.',
    'Please arrive 15 minutes early.',
    'The recipe needs 2.5 cups of flour, 3/4 cup of sugar, and about 1,200 grams of apples.',
    'It costs roughly $12.99 in total, i.e. less than last year.',
    'Mr. and Mrs. Chen moved to Washington, D.C., in 2019.',
    'Their flight was delayed by 45 min. on Oct. 3, 2021.',
    '"Are you coming to the meeting?" asked Maria.',
    'Wait… did you hear that?',
  ],
  'en-GB': [
    "Dr Patel's surgery opens at 8.30 a.m. on weekdays.",
    'The fee is £45.50, or approx. £40 with a student card.',
    'The meeting is on 14 Feb. at No. 10 King St., London.',
    'Prof. Hughes will speak for c. 20 minutes.',
    "'Would you like a cup of tea?' asked Mrs Davies.",
  ],
  'fr-FR': [
    'M. Dubois habite au 12, rue Victor-Hugo, à Paris.',
    'Mme Lefèvre arrive à 18 h 30.',
    'Le billet coûte 24,90 €, soit env. 25 € avec les frais.',
    "La ville compte 1 250 000 habitants, c.-à-d. un peu plus qu'en 2010.",
    'Lisez la p. 45, puis le chap. 2.',
    '« Tu viens au cinéma ce soir ? » demanda Claire.',
    "« C'est incroyable ! » s'écria-t-elle…",
  ],
  'it-IT': [
    'Il sig. Rossi abita in via Garibaldi 15, a Milano.',
    'La dott. Bianchi riceve dalle 9.30 alle 12.00.',
    'La città ha circa 1.300.000 abitanti, ecc.',
    'Leggete a pag. 27 il capitolo 3.',
    '«Vieni anche tu alla festa di sabato?» chiese Giulia.',
  ],
  'es-ES': [
    'El Sr. García vive en la C/ Mayor, núm. 15, 3.º B, en Madrid.',
    'El precio es de 24,95 €, aprox. 25 €.',
    'Vea la pág. 48, p. ej. el ejercicio 2.',
    'Ud. puede pagar con tarjeta.',
    '—¿Vienes al cine esta noche? —preguntó Lucía.',
    '¿Dónde está la estación?',
  ],
  'es-MX': [
    'El Sr. Hernández vive en Av. Insurgentes Sur núm. 1450, en la Ciudad de México.',
    'El boleto cuesta $350.00 pesos, aprox. 20 dólares.',
    '—¿Vas a ir a la fiesta el viernes? —preguntó Daniela.',
  ],
  'pt-BR': [
    'O Dr. Souza atende na Av. Paulista, nº 1.578, em São Paulo.',
    'O valor é R$ 250,00.',
    'Veja a pág. 32, por ex. o exercício 5.',
    '— Você vai à festa no sábado? — perguntou Ana.',
  ],
  'pt-PT': [
    'O Dr. Santos dá consultas na Av. da Liberdade, n.º 120, em Lisboa.',
    'A Sra. Ferreira nasceu em 1979.',
    '— Vais à festa no sábado? — perguntou a Inês.',
  ],
  'de-DE': [
    'Herr Dr. Schmidt wohnt in der Goethestr. 12 in Berlin.',
    'Das kostet ca. 25,50 €.',
    'Am 3. Oktober ist Feiertag.',
    'Die Stadt hat rund 1.500.000 Einwohner, d.h. etwas mehr als 2010.',
    'Siehe S. 45, z.B. Übung 2.',
    'Prof. Weber kommt am 1. Mai.',
    '„Kommst du heute Abend mit ins Kino?“, fragte Lena.',
    'Er sagte: „Das ist großartig!“',
  ],
  la: [
    'Is M. Messala et M. Pisone consulibus regni cupiditate inductus coniurationem nobilitatis fecit.',
    'C. Iulius Caesar et M. Tullius Cicero eodem saeculo vixerunt.',
    'Quo usque tandem abutere, Catilina, patientia nostra?',
  ],
};

describe('demo materials: abbreviations, numbers and dialogue are segmented correctly', () => {
  for (const [lang, expected] of Object.entries(EXPECTED)) {
    it(lang, () => {
      const got = sentences(lang);
      for (const e of expected) expect(got, `missing in ${lang}: ${e}`).toContain(e);
    });
  }
});
