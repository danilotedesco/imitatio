# Tasks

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

- [ ] Decisions D1–D5 (DECISIONS.md)
- [ ] Approval to push branch `v2` to GitHub (D4) and, separately, to deploy publicly
- [ ] Real-device test on your Mac / iPhone / other devices (TESTING.md checklist) and feedback on voices

## Next (Phase 2, in order)

- [ ] Piper engine in a Web Worker behind the `Speaker` interface; voice download manager; audio cache (after D2/D3)
- [ ] MP3/WAV export of a segment, chapter or document (from generated audio)
- [ ] True delayed shadowing and background playback using generated audio
- [ ] Classical Latin option (D5)
- [ ] Saved difficult sentences + bookmarks
- [ ] Dictation mode; intensive loop mode
- [ ] Audio file import (MP3/WAV/M4A)
- [ ] CI workflow on GitHub (unit tests + build) once the repository location is approved
