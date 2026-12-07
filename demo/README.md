# Demonstration and test materials

Short practice texts in every language option Imitatio supports, for:
- trying the app;
- manual testing on real devices (see `testing/imitatio-test-workbook.html`);
- automated segmentation tests (`tests/unit/demo-materials.test.ts` reads these same files).

| File | Language option in Imitatio |
|---|---|
| `texts/en-US.md` | English (American) |
| `texts/en-GB.md` | English (British) |
| `texts/fr-FR.md` | French (France) |
| `texts/it-IT.md` | Italian |
| `texts/es-ES.md` | Spanish (Spain) |
| `texts/es-MX.md` | Spanish (Latin America) |
| `texts/pt-BR.md` | Portuguese (Brazil) |
| `texts/pt-PT.md` | Portuguese (Portugal) |
| `texts/de-DE.md` | German |
| `texts/la.md` | Latin (Italian voice, Ecclesiastical-style): an approximation, not Classical pronunciation |

## How to use them

1. In Imitatio: **My Library → Import file**, choose a file, check the language, and save. Each `#` heading becomes a chapter. You can also paste a file's contents with **New text**.
2. Each file has the same seven sections, each testing something different:

| Section | What it tests |
|---|---|
| Short sentences | Speech start, countdown on very short audio (minimum pause), greetings and questions |
| Long sentences | Chunked speech (over 220 characters), maximum pause, phrase-level splitting |
| Paragraph | Paragraph unit, natural reading, guided routine on one passage |
| Dialogue | Quotation marks and dialogue dashes of each language; speech tags stay with their line |
| Numbers and abbreviations | Titles (Dr., Sr., M., Herr), street and page abbreviations, dates, times, prices, decimals and thousands separators |
| Special characters and punctuation | Accents, ellipses, semicolons, dashes, ¿ ¡, « », „ “, French spacing before ? ! ; : |
| Difficult pronunciation | Tongue twisters and sound contrasts (for voice quality and the learner's own practice) |

## Expected segmentation (sentence level)

The automated test checks these sentences, among others. On a device, step through the sections with → and compare.

- **English (US):** "The appointment is on Jan. 15 at 9:30 a.m." and "Please arrive 15 minutes early." are two segments. "Mr. and Mrs. Chen moved to Washington, D.C., in 2019." is one.
- **English (UK):** "The meeting is on 14 Feb. at No. 10 King St., London." is one segment.
- **French:** "Lisez la p. 45, puis le chap. 2." and "M. Dubois habite au 12, rue Victor-Hugo, à Paris." are one segment each. "« Tu viens au cinéma ce soir ? » demanda Claire." keeps its speech tag.
- **Italian:** "La città ha circa 1.300.000 abitanti, ecc." and "Leggete a pag. 27 il capitolo 3." are two segments.
- **Spanish:** "El Sr. García vive en la C/ Mayor, núm. 15, 3.º B, en Madrid." is one segment. "—¿Vienes al cine esta noche? —preguntó Lucía." keeps the tag with the question.
- **Portuguese:** "O Dr. Souza atende na Av. Paulista, nº 1.578, em São Paulo." and "O Dr. Santos dá consultas na Av. da Liberdade, n.º 120, em Lisboa." are one segment each.
- **German:** "Herr Dr. Schmidt wohnt in der Goethestr. 12 in Berlin." is one segment. "Am 3. Oktober ist Feiertag." does not split after the ordinal. "…etwas mehr als 2010." ends a sentence.
- **Latin:** "Is M. Messala et M. Pisone consulibus … fecit." is one segment (praenomen abbreviations).

Known and accepted behaviour:
- A sentence-final quotation inside dialogue may be split into two segments where it contains two sentences ("„Ach komm! Das wird bestimmt lustig.“"). Each part is a complete sentence.
- After "a.m.", "p.m.", "etc.", "ecc." or "usw.", a capitalised next word starts a new segment. A proper noun after these abbreviations ("at 9 a.m. Monday") would therefore be split.

Voices read numbers, dates and abbreviations in their own way; mistakes there come from the voice engine, not from Imitatio. Note them in the workbook (test V-10).

## Sources and rights

- The modern-language texts were written for Imitatio and may be used freely with the project.
- The tongue twisters ("She sells seashells", "Red lorry, yellow lorry", "Les chaussettes de l'archiduchesse", "Un chasseur sachant chasser", "Trentatré trentini", "Sopra la panca", "Tres tristes tigres", "El perro de San Roque", "Erre con erre", "Pepe Pecas", "O rato roeu", "Três pratos de trigo", "Fischers Fritz", "Blaukraut bleibt Blaukraut") are traditional and in the public domain.
- The Latin passages are public domain:
  - Caesar, *De Bello Gallico* 1.1–1.2;
  - Vergil, *Aeneid* 1.1–3 and 2.49;
  - Cicero, *In Catilinam* 1.1–2;
  - *Veni, vidi, vici* and *Sic transit gloria mundi* (traditional).

  The short greetings and "Roma condita est…" were written for Imitatio.

The texts have not been reviewed by native speakers. Before using them with learners, a native-speaker check of each language is recommended (for example as part of the expert review, VALIDATION_PLAN.md §2).
