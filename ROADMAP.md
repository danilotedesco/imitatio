# Roadmap

Each phase ends with its acceptance criteria met, tests passing, and documentation updated. Status: ✅ done · 🔶 partly · ⏳ planned.

## Phase 1 — MVP (version 0.1) ✅ implemented, awaiting your device testing

Goal: a genuinely usable daily practice tool with your own texts.

### Acceptance criteria

| # | Criterion | How it is verified | Status |
|---|---|---|---|
| 1 | Paste text, or import TXT, Markdown, CSV, PDF (text layer), DOCX, EPUB; text is extracted on the device | Unit tests with real PDF/DOCX/EPUB/CSV/MD files; e2e import tests | ✅ |
| 2 | Extracted text can be reviewed and edited before saving, and edited later | e2e: import review, library edit | ✅ |
| 3 | Optional clean-up: joined lines/hyphenation, page numbers, repeated headers/footers, citation markers, final references section | Unit tests; e2e PDF clean-up toggle | ✅ |
| 4 | Segmentation into phrases, sentences, paragraphs; chapters from headings/EPUB/DOCX; abbreviations (Dr., Sr., Profa., "3. Oktober") not split | 15 segmentation unit tests in 7 languages | ✅ |
| 5 | Choose language and accent (en-US, en-GB, fr, it, es-ES, es-LatAm, pt-BR, pt-PT, de, Latin) and voice; preview the voice; clear message when no voice is installed | e2e missing-voice test; manual on devices | ✅ |
| 6 | Modes: Listen (continuous), Repeat (listen-and-repeat), Shadow (speak along, get-ready countdown) | Unit + e2e | ✅ |
| 7 | Practice pause: fixed, adaptive (measured audio duration × multiplier, min/max), manual | Unit tests with a deterministic clock; e2e measures the real wait is within −0.4/+1.5 s of the expected value | ✅ |
| 8 | Visible countdown; optional tone at "your turn"; skip pause | e2e | ✅ |
| 9 | Repetitions 1–10; automatic or manual progression; pause between segments | Unit + e2e | ✅ |
| 10 | Pause/resume keeps remaining countdown time; previous, next, repeat, jump, chapter navigation | Unit + e2e | ✅ |
| 11 | Speed 0.5×–1.5× passed to the engine; adaptive pause follows the slower/faster audio | Unit + e2e | ✅ |
| 12 | Local library; position and practised segments saved and restored after reload | e2e reload test | ✅ |
| 13 | Optional recording during practice; play original, my recording, or both; delete one or all recordings | e2e with fake microphone | ✅ (basic) |
| 14 | Progress page: today vs daily goal, 14-day chart, listening and speaking-practice time, segments, documents completed, history | e2e statistics test | ✅ |
| 15 | Responsive (phone to desktop), light/dark/sepia, adjustable text size and spacing, keyboard shortcuts | e2e mobile layout test; screenshots | ✅ |
| 16 | Works offline after first visit; installable | e2e offline test | ✅ |
| 17 | Errors are explained (unsupported/damaged/scanned files, denied microphone, missing voice, storage failure) | e2e error tests | ✅ |
| 18 | Real-device check on Mac, Windows, iPhone/iPad, Android | Your testing (TESTING.md checklist) | ⏳ |

## Version 0.2 — Research-informed practice ✅ implemented (branch `research-informed`, not pushed), awaiting device testing and review

Goal: align the practice workflow with the pronunciation and L2 literature, harden the engine, and prepare for evaluation without overstating evidence.

| # | Criterion | How it is verified | Status |
|---|---|---|---|
| 1 | All v0.1 functionality still works | 54 original unit tests and 20 original e2e tests pass unchanged | ✅ |
| 2 | Repeat turn: +5 s, Continue (also while paused), preparation time in the pause formula | Unit + e2e | ✅ |
| 3 | No double playback; settings changes while paused never skip segments | Unit (stale-run guards) + e2e (speech queue depth ≤ 1) | ✅ |
| 4 | Guided routine (8 steps, presets, skip/reorder/adjust) | Unit + e2e full routine | ✅ |
| 5 | Record attempt per segment; Model / Mine / Both; microphone released on pause | e2e (track state checked) | ✅ |
| 6 | Difficult-segment marking and spaced review queue | Unit (date edge cases) + e2e | ✅ |
| 7 | Human audio import with manual segmentation | Unit + e2e (generated WAV, real `<audio>`) | ✅ (manual segmentation only) |
| 8 | Optional reflection; measured vs estimated progress; no scores | e2e | ✅ |
| 9 | User-initiated, text-free activity export with data dictionary | Unit + e2e | ✅ |
| 10 | IndexedDB v1 → v2 migration preserves data; backup v2 with v1 import | Unit (fake IndexedDB) + e2e restore + real-Chrome upgrade from a 0.1 build | ✅ |
| 11 | Voice labelling (online, other accent); no silent substitution | Unit + e2e | ✅ |
| 12 | In-app "Learning methods and scientific foundations"; docs with verified references | Review of text; Crossref check of DOIs; open-access full texts | ✅ (5 of 18 at full-text level; docs/REFERENCE_ACQUISITION.md) |
| 13 | Works offline and under `/imitatio/` | e2e offline; local sub-path check | ✅ |
| 14 | Phone layout of new screens | e2e (no horizontal scroll) | ✅ |
| 15 | Real devices, real voices and microphones | testing/imitatio-test-workbook.html (P0 = release gate) | ⏳ your testing |
| 15a | Other browser engines | Playwright WebKit and Firefox runs (docs/VALIDATION_REPORT.md §0.3) | ✅ run; failures classified (automation limits, one test-harness fix; app defects found were fixed). Not Safari on a device |
| 16 | Expert review and usability pilot | docs/VALIDATION_PLAN.md; decision D9 | ⏳ |

Release gates (experimental release vs effectiveness claims): docs/RELEASE_READINESS.md.

### 0.2 stabilization (release candidate 3) ✅
- Complete backup with audio; all-or-nothing restore; backup offered before the 0.1 upgrade; preview channel; cross-engine runs. Remaining for release: device tests and decisions D3, D6, D8 (docs/RELEASE_READINESS.md §2).
- Deliberately **not** added before the experimental release: new settings or features. Candidates from the usability review (docs/UX_REVIEW.md) wait for the informal check.

## Phase 2 — Personal learning environment ⏳

- Offline neural voices (Piper in a Web Worker; download/manage voices; cache generated audio in IndexedDB) — depends on D2/D3.
- Generated-audio features: MP3/WAV download, true delayed shadowing (adjustable delay), lock-screen/background playback via `<audio>`, offline replay.
- Classical Latin via eSpeak-NG (D5).
- Bookmarks, vocabulary notes. *(Difficult-segment review: done in 0.2.)*
- Dictation mode (type what you hear, then compare text).
- Intensive mode (loop one sentence until "got it").
- *(Audio file import with playback by time ranges: done in 0.2, manual segmentation.)* Optional: include imported audio in backups (as a separate archive).
- Practice history per document; recordings history (keep more than the latest take, optional).
- Word-level highlighting where the engine reports boundaries.

## Phase 3 — Pronunciation training and research ⏳ (Priority 3: documented, not implemented)

Investigate and only ship what can be validated. Requirements before any of these is built:

| Feature | Technical requirements | Scientific requirements |
|---|---|---|
| Automatic alignment of text and imported audio | On-device forced aligner (e.g. a WebAssembly ASR/aligner per language), acceptable model size and speed on phones | Alignment error rates reported per language; no claims beyond segmentation convenience |
| Pitch and rhythm visualisation (model vs learner) | Robust pitch tracking in the browser; time alignment of two recordings | Evidence that visual feedback helps learners at the intended level; displays must not imply a "correct" contour for all contexts |
| Pronunciation-specific acoustic analysis | Phone-level recognition per target accent | Validation against trained human ratings, per L1–L2 pair; error analysis for accent bias |
| Validated pronunciation feedback | All of the above | A study showing that the feedback is accurate and helps (comprehensibility/intelligibility outcomes, not native-likeness) |
| Formal effectiveness research | Activity export (done) | Protocol in docs/VALIDATION_PLAN.md §4; ethics approval; pre-registration |

Earlier ideas in this phase:
- Speech recognition (Whisper via WebAssembly/WebGPU, on-device) for transcription of imported audio and dictation checking — never presented as a pronunciation score.
- Forced alignment of reference and learner audio; rhythm and pause comparison.
- Pitch-contour (intonation) visualisation of original vs. learner.
- Phoneme-level feedback only with a validated model and per-accent targets.

## Phase 4 — Distribution ⏳

- Public PWA deployment (after approval).
- Capacitor builds for iOS/Android (native background audio, file access), Tauri builds for macOS/Windows.
- Cross-device testing matrix; optional encrypted sync between devices (user-controlled storage).
