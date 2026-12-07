# Sentence alignment in Imitatio

How Imitatio lines up a practice text with its translation, how this relates to
Gale & Church (1993), what was measured, and where it fails. Code:
`src/core/align.ts`; tests: `tests/unit/align.test.ts`,
`tests/unit/align-realistic.test.ts`.

## The source

Gale, W. A., & Church, K. W. (1993). A program for aligning sentences in
bilingual corpora. *Computational Linguistics*, 19(1), 75–102.
ACL Anthology J93-1004, <https://aclanthology.org/J93-1004/>.

Verified on 7 Dec 2026: the authors, title, journal, volume, issue, pages and
year match the ACL Anthology record, and the full text (PDF, 28 pages, including
the C program in the appendix) was read. The Anthology lists no DOI, so none is
given.

What the paper does, in short:

- Lengths of mutual translations are strongly correlated. The paper measures
  length **in characters**, white space included (about 117 characters per
  English sentence in its data). Counting words instead increased errors from
  4.2% to 6.5% (section 7.1).
- For a candidate pair, δ = (l₂ − c·l₁) / √(l₁·s²). In the appendix program
  l₁ is replaced by the mean of the two lengths. The parameters are **c = 1**,
  assumed for European pairs (estimated 1.1 for German/English, 1.06 for
  French/English), and **s² = 6.8**. The paper notes that c = 1 "would clearly
  be inappropriate for English-Chinese".
- Cost = −log P(match type) − log P(δ | match), with P(δ | match) = 2(1 − Φ(|δ|)).
- The match types and priors (Table 5) are 1–1 0.89, "1–0 or 0–1" 0.0099,
  "2–1 or 1–2" 0.089 and 2–2 0.011.
- It is a two-step method: paragraphs are aligned first, then sentences within
  each paragraph. Ignoring paragraph boundaries tripled the errors (55 → 170,
  section 7.2). Paragraphs and sentences can be "hard" or "soft" delimiters
  (section 7.5.1).
- The evaluation uses economic reports of the Union Bank of Switzerland in
  English, French and German (725 English sentences). There were 55 errors in
  1316 alignments (4.2%): 5.8% for English–French and 2.7% for English–German.
  1–1 matches were wrong 2% of the time, 2–1 9%, 2–2 33%. Omissions were the
  weakest point: "The most embarrassing category is 1-0, which was never handled
  correctly. In addition, when the algorithm assigns a sentence to the 1-0
  category, it is also always wrong" (p. 85; 13 of 13 missed, Table 6). The
  authors suggest that language-specific methods may be needed for this case.

The second source is Simard, M., Foster, G. F., & Isabelle, P. (1992). Using
cognates to align sentences in bilingual corpora. *Proceedings of the Fourth
Conference on Theoretical and Methodological Issues in Machine Translation of
Natural Languages*, Montréal. ACL Anthology 1992.tmi-1.7,
<https://aclanthology.org/1992.tmi-1.7/>. Verified on 7 Dec 2026: the record and
the full text were read. The Anthology lists no pages and no DOI.

What that paper does, in short:

- Cognates are defined operationally. A candidate token is a run of letters and
  digits with at least one digit, a run of at least four letters, or a single
  punctuation character. Two words are cognates if their first four characters
  are identical, ignoring capitals and accents (so *financed* and *financier*
  match, but *government* and *gouvernement* do not). Numbers and punctuation
  must be identical.
- Cognates alone align worse than lengths. The method the paper recommends has
  two passes. The length-based program keeps every alignment within 30% of the
  best score, and a cognate score, a binomial likelihood ratio of the observed
  number of cognates, then chooses among them.
- The evaluation used Canadian Hansards, English–French. The length-based method
  scored 98.2% and the two-pass method 98.4% on a "base" corpus; on a "hard"
  corpus the errors fell from 80 to 50.
- All three programs missed all 5 omissions in the test corpus: "cognates do not
  provide enough information to solve this problem".

## What Imitatio does: an adaptation, not the published program

Kept as published:

- the dynamic programme over "beads" (runs of sentences on each side);
- the cost function and its form −log prior − log 2(1 − Φ(|δ|)), with δ
  computed as in the appendix (mean of the two lengths) and s² = 6.8;
- the priors of Table 5. The combined values are split evenly between the two
  directions: 1–0 and 0–1 0.00495 each, 2–1 and 1–2 0.0445 each, 2–2 0.011.

Changed, and why:

| Change | Reason |
|---|---|
| Length counts **letters and digits only** | Punctuation and spacing conventions differ (French « » and spaces before ! ?, Spanish ¿ ¡). Not evaluated against counting every character. |
| **c is estimated** from the two texts (total translation length ÷ total practice length), limited to 0.05–20 | Learners pair any languages, including pairs where c = 1 is wrong (Chinese uses far fewer characters than English). |
| **3–1 and 1–3** beads added (prior 0.003 each) | Learner texts are often freer translations than the UBS reports. |
| Search limited to a **band** around the diagonal | Long books stay fast (a 3000-sentence text aligns in a few seconds at most). The band widens with the difference in sentence counts. |
| **Chapters** (`#` headings) are hard boundaries when both texts have the same number. **Paragraphs** are hard boundaries only when every chapter has the same number of paragraphs in both texts | The paper aligns paragraphs first with a separate method. Imitatio does not align paragraphs that differ in number; it then aligns the whole chapter at sentence level, which the paper found about three times less accurate. |
| **Cognates** as a second signal, simplified from Simard, Foster & Isabelle (1992). Their definition is kept for words: at least four letters, the same first four letters, ignoring capitals and accents. Numbers must be equal. Punctuation is not used, and words must be in Latin script. Instead of their two-pass method and binomial score, each shared word lowers the cost of a bead by a fixed 1.2, in the same single pass as the lengths | Simpler and fast enough for long books. It has not been compared with the published two-pass method. Helps most between Romance languages; between different scripts only numbers match, and the method falls back to lengths. |
| Sentences are split by Imitatio's rule-based splitter. For scripts without capital letters, a simpler rule splits at sentence marks (。！？ ؟ । and others). The learner can also choose one sentence per line | The paper used hand-checked UBS sentences. Thai and Lao usually have no sentence marks. |

Additions beyond the paper:

- **Uncertainty is shown, not hidden.** A row is "approximate" if it is not
  one-to-one, or its lengths differ more than |δ| > 1.64 (a correct pair does
  this about one time in ten). A row with an empty side is "unmatched". One or
  two one-to-one rows between doubtful rows are approximate too, because errors
  come in runs. Practice labels the translation "Approximate match" with a link
  to *Check alignment*. Only rows the learner saved there are "checked".
- **Corrections survive edits.** A corrected alignment stores the sentence ids
  of both texts. After an edit, an ordered diff finds which sentences are
  unchanged. Rows whose sentences are all unchanged are kept, with their
  checked state. The part between kept rows is aligned again automatically and
  marked to check.

## Measured on realistic passages

`tests/unit/fixtures/bilingual-passages.ts` holds four short passages written
for this project: French→English, French→Portuguese, Spanish→English and
Italian→English, 7–9 sentences each. Each has one sentence the translator
divided, two sentences the translator combined, and one sentence the translator
omitted. Results of the automatic alignment ("sentences right" = the translation
shown for a practice sentence is exactly the right one):

| Pair | Sentences right | Wrong rows | Every wrong row labelled? |
|---|---|---|---|
| French → English | 7 / 9 | 3 | yes |
| French → Portuguese | 7 / 8 | 1 | yes |
| Spanish → English | 5 / 8 | 4 | yes |
| Italian → English | 6 / 8 | 2 | yes |

Without the cognate signal, French → Portuguese was 4 / 8. The other three
results did not change.

What the passages show:

- **Omitted sentences are not found.** In all four passages the omitted
  sentence was merged into a neighbouring row (a 2–1 row). This matches both
  papers: Gale & Church never handled a 1–0 correctly, and Simard et al. missed
  every omission with and without cognates. Imitatio labels the row
  approximate, so the learner can fix it in Check alignment.
- **A division next to a combination** (1–2 then 2–1) is read as 2–2 or as
  several 1–1 rows. Labelled approximate in every case here.
- **One-to-one stretches** were right in every passage, and the first and last
  sentences were always right.
- **These numbers are not an accuracy estimate.** They come from four short
  passages written for the tests, each deliberately containing the hardest
  cases. They illustrate typical failures and guard against regressions; they do
  not measure how well Imitatio aligns real texts. The paper's 4.2% comes from long, carefully translated
  reports with aligned paragraphs; free literary translations will do worse.

Also tested:

- a 40-chapter text, where an error never crosses a chapter boundary;
- a 3000-sentence text, which aligns in a few seconds at most;
- Chinese (much shorter in characters), Arabic, Persian, Hindi and Hebrew
  splitting;
- Thai with one sentence per line;
- carrying corrections over after edits to either text, including repeated
  sentences.

## Limitations

- Alignment is by length (and shared words). It does not understand meaning.
- Omitted and added sentences are almost never detected automatically. The
  surrounding row is labelled approximate instead.
- Plausible one-to-one rows are shown without a label. They can still be wrong:
  the four passages above had none wrong, but longer free translations may.
  Saving in *Check alignment* is the only way to mark rows as checked.
- Texts with a different number of paragraphs lose the paragraph anchors. Errors
  are then more likely in long chapters.
- Chinese, Japanese and similar scripts are supported as translations, but the
  length ratio is estimated per text and has not been evaluated beyond the
  example in the tests. Thai and Lao need one sentence per line.
- A correction made before 0.3 previews (no sentence ids) cannot be carried over
  after an edit. It is kept, and comes back if the edit is undone.
