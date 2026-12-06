# Tasks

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

- [ ] Decisions D1–D6 (DECISIONS.md); D6 = push/merge/deploy of v0.2
- [ ] Manual device checklist (docs/MANUAL_TEST_CHECKLIST.md), at least one iPhone, one Android, one desktop browser
- [ ] Full texts of Whitworth & Rose 2025, de Jong & Perfetti 2011, Liakin et al. 2017 (+ erratum), Foote & McDonough 2017 (docs/SCIENTIFIC_FOUNDATIONS.md §8)
- [ ] Recruit 2–4 expert reviewers and 5–8 pilot users (docs/VALIDATION_PLAN.md); check whether ethics review is needed
- [ ] Approval to push branch `v2` to GitHub (D4) and, separately, to deploy publicly
- [ ] Real-device test on your Mac / iPhone / other devices (TESTING.md checklist) and feedback on voices

## Next (Phase 2, in order)

- [ ] Piper engine in a Web Worker behind the `Speaker` interface; voice download manager; audio cache (after D2/D3)
- [ ] MP3/WAV export of a segment, chapter or document (from generated audio)
- [ ] True delayed shadowing and background playback using generated audio
- [ ] Classical Latin option (D5)
- [ ] Bookmarks
- [ ] Dictation mode; intensive loop mode
- [ ] Act on expert review and usability findings
- [ ] Optional: Firefox/WebKit Playwright projects (`npx playwright install firefox webkit`), coverage reporting
- [ ] CI workflow on GitHub (unit tests + build) once the repository location is approved
