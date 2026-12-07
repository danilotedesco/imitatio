# Tasks

## Completed (pre-release validation of 0.2.0, 2026-12-06)

- [x] Independent technical review (docs/TECHNICAL_ASSESSMENT.md): microphone start-up race fixed; recording-playback listener leak fixed; blocked database upgrade now explained; recordings refused by storage no longer lost silently; `<main>` no longer takes focus on clicks
- [x] Real-Chrome upgrade test from a real 0.1 build with data; blocked-tab and rollback behaviour measured
- [x] Cross-engine e2e runs: WebKit (desktop, iPhone profile) and Firefox via Playwright 1.48; every failure classified
- [x] Unit coverage measured (`npm run test:coverage`)
- [x] Multilingual demonstration texts (demo/) with segmentation tests; four segmentation errors found and fixed
- [x] Interactive manual test workbook (testing/imitatio-test-workbook.html), 64 tests by priority
- [x] Five references raised to full-text verification from open repositories; reference acquisition table (docs/REFERENCE_ACQUISITION.md)
- [x] Decisions D1–D9 restated with options and consequences (DECISIONS.md); release readiness (docs/RELEASE_READINESS.md)

## Completed (v0.2.0, 2026-12-06, branch `research-informed`)

- [x] Baseline: typecheck, 54 unit, build, 20 e2e, npm audit recorded (docs/VALIDATION_REPORT.md)
- [x] Literature: 8 initial references verified against Crossref (abstract level where available), 8 additional references; evidence matrix (docs/SCIENTIFIC_FOUNDATIONS.md, docs/REFERENCES.bib)
- [x] Engine hardening: run guards, +5 s, Continue while paused, settings change while paused, capped manual-turn credit, microphone release, listener leak
- [x] Pause formula with preparation time; speed chips; clearer explanations
- [x] Guided routine with presets (not CEFR) and per-step customisation
- [x] Record attempt per segment; Model / Mine / Both comparison
- [x] Difficult-segment labels and spaced review queue (1/3/7/14/30 days), Home and Progress hints
- [x] Human audio import with manual segmentation (audio editor)
- [x] Sessions, measured vs estimated progress, optional reflection
- [x] Activity export (CSV/JSON) and data dictionary
- [x] IndexedDB v2 migration; backup v2; delete-everything covers new stores
- [x] Voices: other-accent and online labelling; privacy wording
- [x] Language handling fixes (quotes, dialogue dashes, list numbers, hyphenated compounds, page numbers)
- [x] Accessibility: skip link, single live announcement per turn, keyboard `+`, contrast fix (sepia)
- [x] PWA: update prompt; `/imitatio/` offline check
- [x] In-app About → Learning methods and scientific foundations; intro card
- [x] Tests: 147 unit, 35 e2e (+1 on-demand screenshot test)
- [x] Docs: SCIENTIFIC_FOUNDATIONS, REFERENCES.bib, PEDAGOGICAL_DESIGN, VALIDATION_PLAN, VALIDATION_REPORT, MANUAL_TEST_CHECKLIST, DATA_DICTIONARY; README and project documents updated

## Completed (v0.1.0, 2026-12-06)

- [x] Review uploaded materials, original repository and requirements PDF; status assessment (docs/ASSESSMENT.md)
- [x] Preserve original: tag `v1-original`, branch `v2`, v1 moved to `legacy/`, committed venvs/logs/build output dropped from the v2 tree
- [x] Architecture and engine comparison (ARCHITECTURE.md); decisions D1–D5 prepared (DECISIONS.md)
- [x] Core: segmentation (phrase/sentence/paragraph, chapters, pairs, 7-language abbreviations), clean-up, adaptive timing, practice sequencer
- [x] Extraction: TXT, Markdown, CSV pairs, DOCX, EPUB, PDF (pdf.js legacy)
- [x] Storage: IndexedDB documents, progress, recordings, daily stats; backup export/restore; persistent-storage request
- [x] Audio: Web Speech speaker (voice ranking, chunking, watchdogs, clear errors), microphone recorder, cue tone, compare playback
- [x] UI: Home, My Library, Import/Review, Edit, Practice (Listen/Repeat/Shadow), Progress, Settings; light/dark/sepia; responsive; keyboard shortcuts
- [x] PWA: manifest, icons, offline service worker, wake lock, Media Session controls
- [x] Tests: 54 unit tests, 20 end-to-end tests (desktop + mobile + offline)
- [x] Documentation: README, ROADMAP, ARCHITECTURE, CHANGELOG, TASKS, DECISIONS, TESTING, KNOWN_ISSUES

## Waiting on you

- [ ] Decisions D1–D9 (DECISIONS.md). Most urgent: D7 (how to reach a test build from phones), D6 (push/merge/deploy), D8 (form of release), D3 (licence)
- [ ] P0 tests of the workbook on at least one iPhone, one Android phone and one desktop browser (testing/imitatio-test-workbook.html)
- [ ] Real voice check in the languages you will advertise (workbook V-02 to V-04)
- [ ] Full texts still missing: Whitworth & Rose 2025, Foote & McDonough 2017, Lee et al. 2015, Kim & Webb 2022, Liakin et al. 2017 with erratum, Hamada 2019, Brooke 1996 (docs/REFERENCE_ACQUISITION.md)
- [ ] Expert reviewers (1–2) and informal usability testers (3–5); ask your IRB office about review (D9)
- [ ] Optional: native-speaker check of the demo texts

## Next (Phase 2, in order)

- [ ] Piper engine in a Web Worker behind the `Speaker` interface; voice download manager; audio cache (after D2/D3)
- [ ] MP3/WAV export of a segment, chapter or document (from generated audio)
- [ ] True delayed shadowing and background playback using generated audio
- [ ] Classical Latin option (D5)
- [ ] Bookmarks
- [ ] Dictation mode; intensive loop mode
- [ ] Act on expert review and usability findings
- [ ] Content Security Policy via `<meta>` (docs/TECHNICAL_ASSESSMENT.md §13), after the device tests
- [ ] Cross-engine e2e in CI on Linux (Playwright browsers are available there), once D4/D6 allow pushing
- [ ] CI workflow on GitHub (unit tests + build) once the repository location is approved
