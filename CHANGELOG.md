# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org/).

## [0.3.0] — 2026-12-07 — Bilingual reading, quick units, new visual identity (experimental)

### Added
- **Optional translation for any text document** ("bilingual reading"):
  - Add to library asks for the title, the text to practise and, optionally, a translation; either text can be pasted or imported from a file (PDF, Word, EPUB, Markdown, TXT). The Review step confirms both languages (pre-selected from the text, always the learner's choice).
  - Practice shows the aligned translation in soft blue beside the current segment on large screens, or below it (Settings; always below on phones), and paragraph by paragraph in Listen mode. Long translations are left-aligned with a comfortable line length. Clicking a translation sentence moves to the practice text it belongs to.
  - **Text** and **Translation** switches in the practice toolbar, independent of each other: both, text only, translation only (reverse translation) or neither (listening). A new immersion (text hidden) hides the translation too until you choose otherwise; your choice is remembered. "Reveal text" and "Reveal translation" show either for one segment. **T** switches the translation.
  - Automatic sentence alignment, adapted from Gale & Church (1993): sentence lengths plus shared words (cognates, numbers, names), anchored on matching chapters and paragraphs. Nothing is sent anywhere. What follows the paper, what differs and measured results: docs/ALIGNMENT.md.
  - Uncertain rows are never shown as exact: an approximate match is labelled in practice, with a link to **Check alignment**; a sentence with no match says so.
  - **Check alignment** screen: every row pairs practice sentences with translation sentences and shows its status (checked, automatic, to check, no match); move a sentence up or down, join or split rows, reset to automatic. Saving marks every row as checked.
  - Corrections survive edits: after editing either text, rows whose sentences are unchanged keep your corrections; only the rows around the edit are aligned again and marked to check. The edit page says so.
  - Translation languages: about 50 written languages (a translation is never spoken, so no voice is needed), including right-to-left display for Arabic, Persian, Urdu and Hebrew, sentence splitting for Chinese, Japanese, Korean, Hindi and other scripts without capitals, and "Each line of the translation is one sentence" (suggested for Thai).
  - The translation is never spoken: audio is generated only for the practice language.
  - Library cards show a translation badge; library search includes the translation.
- **Phrases | Sentences | Paragraphs** control on the Practice page. It keeps the exact place in the text (phrase → paragraph → phrase returns to the same phrase), carries on playing if practice was running, waits for an automatic recording to finish before switching, and is disabled during a manual recording.
- Progress saved at one unit now reopens at the same place when another unit is chosen (previously it restarted at the beginning).

### Changed
- New colour palette and visual hierarchy in light, dark and sepia: teal-green for listening and primary actions, amber for "your turn" (speaking and waiting), soft blue for translations, muted red for recording. Countdown ring turns amber during your turn; phase labels are tinted pills; clearer selected states, navigation indicator, library cards, focus rings and headings. All text pairs meet WCAG 4.5:1 and indicators 3:1 (automated test).
- `lang` attributes on practice and translation text (correct screen-reader pronunciation and hyphenation).
- Web-app manifest theme colour, favicon and app icons (including the maskable and Apple touch icons) use the new teal `#39796B`.
- Licensed under MIT. The licence and the third-party notices are served with the app (LICENSE.txt, THIRD_PARTY_NOTICES.txt, also offline) and linked from the About page.

### Data
- Documents may carry an optional `translation` field. No IndexedDB version change; backups stay at format 3 and are compatible in both directions (0.2 restores a 0.3 backup and keeps the translation). A damaged translation or corrected alignment in a backup is left out without losing the document, and the restore message says how many were left out.
- Settings gain `immersionTranslation` (null until chosen) and `translationLayout` (`side` or `stacked`); older settings are filled with the defaults.

### Tests
- Unit: 352 (was 193): alignment (one-to-one, 2–1, 1–2, added and dropped sentences, paragraph and chapter anchors, long texts, manual edits, corrections carried over after edits, repeated sentences), four realistic passages (French→English, French→Portuguese, Spanish→English, Italian→English) with omitted, divided and combined sentences, other writing systems, segment offsets and position mapping, translation storage, backups and damaged data, settings, contrast of every theme.
- End-to-end: 24 bilingual scenarios (desktop and phone): the four text/translation views and the immersion default, layouts, uncertainty labels, corrections across edits, unit changes and reopening, a 30-chapter text, restore warnings, right-to-left translations, offline, backup, alignment editor, unit switching, recordings, audio language, keyboard.

## [0.2.0] — 2026-12-06 — Research-informed practice

### Stabilization (release candidate 3, not yet released)
- **Added:**
  - **complete backup** (.zip) with recordings, imported audio, texts, progress and settings; every file is checked with SHA-256 on restore;
  - the backup without audio now includes settings (format version 3); each backup's contents are described next to its button;
  - a one-time screen before the upgrade from 0.1 offers a backup;
  - a preview build channel (`npm run build:preview`) with its own app name and a banner, for testing on a separate origin;
  - unit-failure log (`test-logs/unit-failures.jsonl`) and repeat runner (`npm run test:repeat`).
- **Fixed:**
  - a restore that failed part-way could leave partial data; restores are now all-or-nothing;
  - in Safari/WebKit, a button at the bottom of a scrolled page could ignore a mouse click (the pressed-button style caused a re-layout);
  - importing audio in a private window showed a technical error; it now explains that private browsing cannot store audio.
- **Changed:** Latin is labelled "Italian voice, Ecclesiastical-style" and the note says it is not Classical pronunciation.
- **Tests:** backup, recovery and migration unit tests (realistic, interrupted and failed); Firefox, WebKit, iPhone-sized WebKit and private-WebKit projects; upgrade-and-recovery and preview-isolation scripts in real Chrome.

### Pre-release validation (release candidate 2, not yet released)
- **Fixed:**
  - pausing while the microphone was still opening could leave it open and recording;
  - a recording that the browser refuses to store (full storage, Safari private browsing) was lost silently; it now stays playable on the page and the learner is told;
  - an abort listener leaked after "Mine" / "Both" playback.
- **Fixed, sentence splitting:**
  - "chap." is an abbreviation;
  - a new sentence starts after "a.m.", "p.m.", "etc.", "ecc." or "usw." when the next word is capitalised;
  - German street abbreviations ("Goethestr. 12");
  - four-digit years are no longer read as German ordinals.
- **Added:**
  - a message when an older Imitatio tab blocks the database upgrade (previously the app waited silently);
  - multilingual demonstration texts (demo/);
  - an interactive manual test workbook (testing/);
  - unit coverage (`npm run test:coverage`).
- Test helper: the microphone instrumentation in the e2e tests keeps a reference to `navigator.mediaDevices`, so its replacement `getUserMedia` also holds in WebKit.
- **Changed:** `<main>` is focusable only while the skip link moves focus to it.
- **Docs:** technical assessment, release readiness, reference acquisition table; five references verified against full texts; decisions D7–D9.


### Added
- **Guided practice:** an optional eight-step routine over a paragraph or section (listen, read along, repeat, shadow slower, shadow, record yourself, listen back, mark). Beginner, Intermediate, Advanced and Custom presets are starting points, not levels; each step can be skipped, reordered or adjusted.
- **Review:** mark segments as *Needs practice*, *Getting comfortable* or *Comfortable*; marked segments return after 1, 3, 7, 14 or 30 days. Review screen with filters, "Review today", "Postpone a day" and removal; review sessions play only due segments.
- **Authentic audio:** import a recording (MP3, M4A, WAV and others the browser supports), split it by hand, add optional transcripts, and practise it in every mode.
- **Recording:** record an attempt for any segment; compare *Model*, *Mine* or *Both*.
- **More time:** "+5 s" button and `+` key during your turn; *Continue* also works while paused; preparation time in the adaptive pause (`audio × multiplier + preparation`, within min/max).
- **Progress:** practice sessions with active time (pauses excluded); measured values shown separately from estimates; optional short reflection after a session (off by default).
- **Activity export:** CSV/JSON of sessions, daily totals and review items, without texts, titles or audio (docs/DATA_DICTIONARY.md).
- **About → Learning methods and scientific foundations**, with verified references and stated limitations; a short introduction card on Home.
- Voices of the same language with another regional accent are offered and labelled; online voices are explained.
- Update prompt when a new version is available.
- Accessibility: skip link, one screen-reader announcement per turn, accessible names for icon buttons.
- Documentation: scientific foundations and evidence matrix, references (BibTeX), pedagogical design, validation plan and report, manual test checklist, data dictionary.
- Tests: 147 unit tests (from 54) and 35 end-to-end tests (from 20).

### Changed
- Browser database upgraded to version 2 (review, sessions and media stores). Existing data is kept. Backups use format 2 and include review items and sessions; format-1 backups still import.
- The microphone is released whenever practice pauses or stops.
- The service worker no longer reloads the page automatically on update.
- Sepia theme: muted text darkened to meet WCAG AA contrast.
- Progress chart uses calendar dates (correct across daylight-saving changes).

### Fixed
- *Continue* while paused in a manual pause did nothing.
- Changing settings while paused could skip segments.
- A manual turn left open could add unlimited "speaking" time.
- Abort listeners leaked during long sessions.
- Screen readers announced every second of the countdown.
- Sentence splitting: Spanish dialogue dashes, German closing quotes, numbered lists; clean-up no longer joins genuine hyphenated compounds or removes meaningful standalone numbers.
- Imported-audio playback could hang after the first tap (iOS unlock race).
- Review filters overflowed on phones.

## [0.1.0] — 2026-12-06 — Imitatio v2 MVP

A complete rewrite as a local-first, installable web app. No server.

### Added
- Library stored on the device (IndexedDB): paste text or import TXT, Markdown, CSV, PDF, DOCX and EPUB; review and edit before saving; edit, search and delete later.
- Optional clean-up for PDFs and papers: join wrapped lines and hyphenation, remove page numbers and repeated headers/footers, citation markers and the final references section.
- Segmentation into phrases, sentences or paragraphs, with chapters from headings, DOCX and EPUB, and abbreviation handling in English, French, Italian, Spanish, Portuguese, German and Latin.
- Languages and accents: English (US, UK), French, Italian, Spanish (Spain, Latin America), Portuguese (Brazil, Portugal), German, Latin (Italian-voice approximation, labelled).
- Voice choice per language with preview, quality ranking and clear guidance when no voice is installed.
- Practice modes: Listen (continuous reading with sentence highlighting), Repeat (listen-and-repeat), Shadow (speak along with a get-ready countdown).
- Practice pause: fixed, adaptive (measured audio duration × multiplier with min/max) or manual; visible countdown; optional tone; skip pause.
- Repetitions, automatic or manual progression, pause between segments, speed 0.5×–1.5×, previous/next/repeat, position slider, chapter navigation, keyboard shortcuts.
- Optional recording during your turn or while shadowing; play original, your recording, or both; delete recordings.
- Immersion option (hide text until revealed).
- Saved position and practised segments per document; Home "Continue" card.
- Progress: daily goal, 14-day chart, listening and speaking-practice time, segments, completed documents, history.
- Settings: light/dark/sepia/automatic theme, text size, line spacing, voices, practice defaults, microphone and recordings, backup export/restore, delete all data.
- CSV import keeps the v1 prompt/response format (choose which column to practise; optionally speak the prompt first).
- Offline support and installation (service worker, manifest, icons); screen wake lock and lock-screen controls where supported.
- Unit tests (Vitest) and end-to-end tests (Playwright, desktop/mobile/offline).

### Changed
- Removed the Flask/Render backend and edge-tts dependency (no cold starts, no text sent to a server).

### Preserved
- The original application is unchanged at tag `v1-original` and in `legacy/`.

## [1.x] — before 2026-12 — original Imitatio

React + Vite front end with CSV flashcards and browser speech; Flask + edge-tts back end on Render for MP3 export. See `legacy/README.md`.
