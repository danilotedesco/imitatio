# Testing

## How to run

```bash
npm run typecheck                     # TypeScript, no emit
npm test                              # unit tests
npm run build && npm run test:e2e     # end-to-end (Chrome; desktop + mobile projects)
SCREENSHOTS=/tmp/shots npx playwright test screens --project desktop   # optional screenshots for visual review
npm run test:coverage                 # unit tests with a coverage report (coverage/index.html)
testing/cross-engine/run.sh firefox webkit webkit-tall webkit-iphone   # same e2e tests in Firefox and WebKit (Playwright 1.48 in a temporary folder; needs a prior build)
```

Human testing on real devices: open `testing/imitatio-test-workbook.html` in any browser (no server needed). Demo texts for each language are in `demo/texts/`.

## Automated tests

Without a downloaded Playwright browser, point Playwright at an installed Chrome, e.g. on macOS:
`CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npx playwright test`.

### v0.3 additions (bilingual reading, unit control, visual identity)

Unit (`tests/unit/`, 352 tests in total; 193 before v0.3):

| File | What is checked |
|---|---|
| `align.test.ts` | Segment offsets point at the right text at every unit; phrase ↔ sentence ↔ paragraph position mapping (round trip returns to the same phrase); ids unchanged; Gale–Church alignment: 1–1, 2–1 (merged), 1–2 (split), added (0–1) and dropped (1–0) sentences, paragraph and chapter anchors, full coverage for uneven counts, a 3000-sentence text; translation of a phrase / sentence / paragraph incl. "wider" flag; monolingual documents give no map; join / split / move with only valid results; a saved correction is used only while both texts are unchanged |
| `align-realistic.test.ts` | Four constructed passages (French→English, French→Portuguese, Spanish→English, Italian→English; fixture `tests/unit/fixtures/bilingual-passages.ts`), each with an omitted, a divided and two combined sentences: sentence counts; accuracy at least as measured (7/9, 7/8, 5/8, 6/8 sentences exactly right); every wrong row labelled approximate or unmatched, none presented as confirmed; the learner's correction used and confirmed. Corrections carried over after editing either text (edited, added and removed sentences); legacy corrections without sentence ids; a 40-chapter text (alignment per chapter, a correction kept after an edit in another chapter, repeated sentences); scripts without capitals (Chinese, Japanese, Arabic, Persian, Hindi, Hebrew), cased languages unchanged, Thai one sentence per line, a Chinese translation aligned despite very different character counts. Results and their meaning: docs/ALIGNMENT.md |
| `bilingual-storage.test.ts` | Translation and corrected alignment stored in IndexedDB; database version unchanged; 0.2 documents load unchanged; JSON and ZIP backups carry the translation, sentence ids, checked rows and the one-sentence-per-line choice; format 1 and 2 backups restore as monolingual; damaged translations and alignments left out without losing the document, and counted (JSON and ZIP) so the learner is warned; damaged sentence ids dropped on their own; settings defaults (`showTranslation`, `immersionTranslation` null, `translationLayout`) |
| `contrast.test.ts` | Reads `src/styles/app.css`: every text pair ≥ 4.5:1 and every indicator ≥ 3:1 in light, dark and sepia (96 checks); state colours distinct |

A one-off check (not kept in the suite, because it needs the 0.2 source) ran the 0.2 storage code from `research-informed` against a 0.3 backup: the translation is restored and survives an edit in 0.2.

End-to-end (`tests/e2e/bilingual.spec.ts`, `bilingual-reading.spec.ts`, `bilingual-mobile.spec.ts`), 24 scenarios:

| Test | |
|---|---|
| Add a text with a translation; aligned translation per sentence, `lang` attributes, 2–1 row labelled; library badge | ✅ |
| Show / hide with the button and T; remembered after reload; side-by-side Listen reader; click a translation sentence to move | ✅ |
| Audio only in the practice language (Listen and Repeat; spoken log checked) | ✅ |
| Phrases / Sentences / Paragraphs: selected state, place kept (round trip), translation updated, unit and place remembered after reload | ✅ |
| Unit change while playing: continues from the same place, nothing skipped, never two utterances at once | ✅ |
| Unit control disabled during a manual recording; the recording is kept | ✅ |
| Unit change during an automatic recording waits until the recording ends (also from the settings panel) | ✅ |
| Alignment editor: split, save, practice uses the correction, move with arrows, reset to automatic | ✅ |
| Edit and remove a translation; import a translation file | ✅ |
| Import both texts from files on Add to library | ✅ |
| A text without translation works as before | ✅ |
| Backup → delete everything → restore keeps the translation | ✅ |
| Keyboard and screen-reader names of the new controls | ✅ |
| Text and Translation switches: all four views; a new immersion hides both; Reveal translation for one segment; reverse translation remembered after reload; T | ✅ |
| Listen mode, reverse translation: only the practice paragraphs are hidden | ✅ |
| Text switch disabled during the guided routine | ✅ |
| Layout on a large screen: beside (default) and below, in Repeat and Listen | ✅ |
| Approximate match labelled, link to Check alignment; "Mark all rows as checked" removes the label | ✅ |
| A correction survives an edit of the practice text, unit changes and reopening; only the edited row is unchecked | ✅ |
| A 30-chapter bilingual text: sentence counts, chapter navigation, translation in the last chapter | ✅ |
| Restoring a backup with a damaged translation: warning shown, text restored without it | ✅ |
| Arabic translation shown right to left with `lang` and `dir`; Thai suggests one sentence per line | ✅ |
| Phone: no horizontal scrolling (import, practice, reader, alignment, edit); tap targets of the unit control and the Text / Translation switches; reverse translation; the countdown is scrolled above the control dock when the turn starts; translation stacked under paragraphs | ✅ |
| Phone, offline after the first visit: add a bilingual text, practise, open the alignment editor | ✅ |

Results on 7 Dec 2026 (macOS 12), after the release refinements: unit 352 passed; Chrome (project config) 64 passed, 3 on-demand skipped; Firefox 131 and WebKit 18 (Playwright 1.48, `testing/cross-engine/run.sh`): desktop 59 passed each, phone profiles (firefox-mobile, webkit-iphone) 5 passed each, private WebKit 2 passed. A first cross-engine run found three failures: two were test timing defects (the long-text test chose a chapter before the practice page loaded), and one was an app defect on iPhone-sized screens (the countdown could sit behind the control dock), fixed by scrolling it into view when the turn starts. All of these pass in the rerun. `testing/upgrade/run.sh` (real Chrome, 0.1 library → this build): pre-upgrade screen shown, backup made, library upgraded intact, 0.1 refuses the upgraded library, recovery in 0.1 from the backup works. Typecheck, build and `npm audit --omit=dev` (0 vulnerabilities) clean; 4 moderate findings in development tools only.

Screenshots for visual review: `SCREENSHOTS=docs/screenshots/after npx playwright test screens-compare --project desktop` (desktop and phone sizes; the same steps run on older builds for "before").

### Unit tests (Vitest), `tests/unit/`: 147 tests (v0.2.0)

v0.2 added `engine`, `review`, `session`, `storage` (fake IndexedDB migration and backup), `voices`, `language` (jsdom; multilingual, clean-up, script text, 1 MB input), `guided`, `researchExport` and `clips` test files. The original 54 tests are unchanged apart from adding `prepSeconds: 0` to `WaitSettings` objects (required by the new type; reproduces the old formula exactly).

| Area | What is checked |
|---|---|
| Sentence splitting | English, Spanish (¿¡, Sra.), Portuguese (Dr., Profa.), German ordinals ("3. Oktober"), Latin; abbreviations and initials (J. R. R.); quotes; decimals; ellipses |
| Phrases / paragraphs / chapters | Clause splitting with merging of tiny pieces; `# ` headings; prompt/response pairs; stable unique segment ids |
| Clean-up | Line joining and hyphenation, page numbers, running headers across pages, citation markers, references section |
| Timing | Fixed, adaptive (× multiplier, min/max clamp), manual |
| Practice sequencer (deterministic fake clock and speaker) | Step plans per mode; wait = measured audio × 1.5; clamping; fixed; manual continue; repetitions; manual progression; skip countdown; pause keeps remaining time; pause during playback replays; next/prev/repeat while running; navigation while paused; speech error → readable message; prompt spoken first in prompt language; recording during the practice window; cue; rate affects audio and therefore the adaptive wait |
| Extraction | Real fixture files: PDF (Chrome-generated, 2 pages, with citations), DOCX (headings + Portuguese), EPUB (spine order, title, chapters), CSV (v1 format, column choice), Markdown, UTF-8/Windows-1252 decoding, unsupported and damaged files |

### End-to-end tests (Playwright + Chrome), `tests/e2e/`: 35 tests + 1 on-demand screenshot test

v0.2 scenarios (`learning.spec.ts`, `layout-mobile.spec.ts`):

| Test | Result |
|---|---|
| +5 s extends the turn; Continue while paused moves on | ✅ |
| Repeated play presses and mode switches never queue two utterances | ✅ |
| Full guided routine (8 steps) incl. recording with microphone released, marking, session in Progress | ✅ |
| Mark → Review → Review today → Practise due → rate → rescheduled → remove | ✅ |
| Progress shows Measured/Estimated; CSV and JSON exports contain no text | ✅ |
| Optional reflection saved and shown | ✅ |
| Backup (v2) → delete everything → restore incl. review items | ✅ |
| Recording practice: microphone tracks ended on pause | ✅ |
| Denied microphone: explained, recording stays off | ✅ |
| pt-PT other-accent label; online French voice disclosure | ✅ |
| `<img onerror>` / `<script>` in an imported TXT are not executed | ✅ |
| Generated WAV import → split → practise clip with real `<audio>` | ✅ |
| Skip link, accessible names, Space and `+` keys, live "Your turn" / "Paused." | ✅ |
| Review and About open offline | ✅ |
| Phone viewport: no horizontal scroll on Practice, Guided, Review, About, Progress, Settings, Home | ✅ |

v0.1 scenarios (unchanged):

Speech is replaced by a deterministic fake engine that "speaks" for a time proportional to the text length and fires real start/end events. The microphone is Chrome's fake device.

| Test | Result |
|---|---|
| Paste → review → save → first sentence shown; "Dr." not split | ✅ |
| Repeat mode: real wait measured in the browser is within −0.4 s / +1.5 s of audio × 1.5, then auto-advance | ✅ |
| Pause in countdown freezes the number; resume continues without replaying audio | ✅ |
| Manual pause waits until Enter | ✅ |
| 2 repetitions play the sentence twice | ✅ |
| Position persists after reload; Home shows "Continue" | ✅ |
| Listen mode highlights and advances; chapter navigation | ✅ |
| Speed is passed to the engine | ✅ |
| Shadowing with recording; compare buttons; delete recording | ✅ |
| Immersion hides and reveals text | ✅ |
| Library edit (practised count resets for changed text) and delete | ✅ |
| Missing voice: warning at import, clear error on play | ✅ |
| Statistics recorded and shown on Progress | ✅ |
| Import PDF with citation clean-up | ✅ |
| Import DOCX with chapters; Portuguese detected | ✅ |
| Import EPUB; title and Italian detected | ✅ |
| Import v1 CSV pairs; prompt shown; Latin approximation note | ✅ |
| Unsupported `.doc` and damaged PDF → readable errors | ✅ |
| Mobile (Pixel 7 viewport): bottom navigation, no horizontal scroll, play button visible, practice runs | ✅ |
| Offline: app reloads and imports a PDF with the network off (service worker) | ✅ |

### Results log

| Date | Version | Unit | E2E | Notes |
|---|---|---|---|---|
| 2026-12-06 | 0.1.0 | 54/54 ✅ | 20/20 ✅ | Linux, Chrome for Testing 158, Node 22 |
| 2026-12-06 | 0.1.0 (baseline re-run) | 54/54 ✅ | 20 ✅, 1 skipped (screenshots) | macOS 12.7.6, Chrome 150, Node 24.13 |
| 2026-12-06 | 0.2.0 | 147/147 ✅ | 35 ✅, 1 skipped (screenshots) | macOS 12.7.6, Chrome 150, Node 24.13; details in docs/VALIDATION_REPORT.md |
| 2026-12-06 | 0.2.0 RC2 (pre-release review) | 178/178 ✅ | 37 ✅, 1 skipped (screenshots) | Chrome 150. One unit run showed 1 unreproduced failure (VALIDATION_REPORT §0.2). Coverage: 38% statements overall, `core` 93% |
| 2026-12-06 | 0.2.0 RC2, other engines | — | Firefox 131: 33 ✅ 1 ✘; WebKit 18.0 (1280×1600): 25 ✅ 9 ✘; WebKit iPhone emulation: 2 ✅ 1 ✘ | Playwright 1.48. Every failure classified in VALIDATION_REPORT §0.3: automation limits, one test-harness defect (fixed), one real private-storage behaviour (handled) |

Not executed: physical devices, Safari on iOS or macOS, real voices and microphones, screen readers.

## Manual device checklist (needs real hardware)

The full v0.2 checklist is [docs/MANUAL_TEST_CHECKLIST.md](docs/MANUAL_TEST_CHECKLIST.md). The short v0.1 list below remains valid.

Automated tests cannot judge real voices, real microphones, or iOS/Android audio behaviour. Please try these on your devices and note the result in this table.

1. Open the app; install it (Add to Home Screen / Install).
2. Settings → Voices: are voices listed for the languages you need? Preview one.
3. Open a sample text (Home) in your target language; press play in **Repeat** mode.
   - Does speech start on the first tap? Does the countdown start right after the sentence ends?
   - Does the pause length feel proportional to the sentence?
4. Pause during the countdown, wait, resume. Pause during speech, resume (the sentence restarts).
5. Turn on recording (Settings in the practice screen) and allow the microphone. Speak during your turn. Play **My recording** and **Compare**.
6. Switch to **Listen** and let it read a few sentences. Lock the screen: what happens? (Expected on iOS: speech stops.)
7. Import a real PDF and an EPUB you study with. Is the text order correct? Do the clean-up options help?
8. Close the app, reopen it: is your position kept?
9. Turn on airplane mode and reopen the installed app.

| Device / browser | Voices OK | Timing OK | Recording OK | Offline OK | Notes |
|---|---|---|---|---|---|
| Mac + Safari | | | | | |
| Mac + Chrome | | | | | |
| iPhone + Safari (installed) | | | | | |
| iPad + Safari | | | | | |
| Windows + Edge | | | | | |
| Android + Chrome | | | | | |
