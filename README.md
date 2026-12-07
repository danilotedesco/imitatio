# Imitatio

**Listen. Imitate. Improve.**

Imitatio turns your own texts into listening, repetition and shadowing practice. Import a book chapter, an article or your notes, choose a language, accent and voice, and practise sentence by sentence: listen, wait for your turn, repeat aloud, and move on, at your own pace.

It is a **local-first, installable web app**: it starts instantly, works offline, and keeps your documents and recordings on your device. There is no server, no account and no cost.

> **Experimental.** Imitatio is an experimental, personal project. It has been tested automatically in several browsers and by its author on real devices, but it has not been studied with learners, and there is no evidence yet that it improves pronunciation or fluency. It does not score your pronunciation. Voice quality depends on your device. Translations are lined up automatically and can be wrong; uncertain matches are labelled. Back up your library before upgrading.

> Version 0.3.0. The original Imitatio (v1) is preserved at tag `v1-original` and in [`legacy/`](legacy/).

## What it does

- **Your material:** paste text, or import PDF, Word (.docx), EPUB, Markdown, TXT, or CSV prompt/response lists (the v1 flashcard format). You can also import a **recording of a real speaker** (MP3, M4A, WAV and others) and split it into segments by hand. Review and edit the text before saving; optionally remove page numbers, running headers, citation markers and the reference list.
- **Bilingual reading (optional):** add a translation in a language you know (about 50 written languages, including right-to-left scripts), pasted or imported from a file. During practice it appears in soft blue beside or below the current segment, and paragraph by paragraph in Listen mode. Show or hide the **Text** and the **Translation** independently: both, text only, translation only (reverse translation) or neither (listening). Imitatio lines the two texts up sentence by sentence on your device, labels the matches it is unsure of, and lets you correct any row in **Check alignment**; your corrections survive later edits. Only the practice text is read aloud. How the alignment works and where it fails: [docs/ALIGNMENT.md](docs/ALIGNMENT.md).
- **Units:** switch between **Phrases | Sentences | Paragraphs** directly on the Practice page, without losing your place. Chapters come from headings, DOCX and EPUB.
- **Languages and accents:** English (US, UK), French, Italian, Spanish (Spain, Latin America), Portuguese (Brazil, Portugal), German, and Latin (read by an Italian voice: an approximation of Ecclesiastical pronunciation, not Classical; clearly labelled). Choose and preview any voice installed on your device.
- **Modes:**
  - *Listen*: continuous reading with the current sentence highlighted.
  - *Repeat*: hear a sentence, then repeat it during a pause with a visible countdown.
  - *Shadow*: speak along with the voice, with a get-ready countdown.
  - *Guided*: an optional step-by-step routine over one passage (listen, read along, repeat, shadow slower and then more naturally, record yourself, listen back, mark what is difficult). Every step can be skipped, reordered or adjusted.
- **Timing you control:** fixed pause, adaptive pause (measured audio length × multiplier + preparation time, within a minimum and maximum), or manual; **+5 s** during your turn; repetitions; automatic or manual progression; speed 0.5×–1.5×; optional tone when it is your turn.
- **Recording (optional):** record yourself during your turn or while shadowing, or record an attempt for any segment, then play the model, your recording, or both. The microphone is released when you pause. Recordings stay on the device and can be deleted.
- **Review:** mark segments as *Needs practice*, *Getting comfortable* or *Comfortable*; they come back on later days (after 1, 3, 7, 14 or 30 days). These are your own judgements, not scores.
- **Progress:** position and practised sentences are saved per document; sessions, daily goal, 14-day chart. Measured values (listening time, plays, recorded time) are shown separately from estimates (time you had to speak). Optional short reflection after a session. No pronunciation scores, no streaks.
- **Activity export (optional):** CSV or JSON of your sessions and settings, without any text or audio, for your records or a study you choose to join ([data dictionary](docs/DATA_DICTIONARY.md)).
- **Comfort:** light, dark and sepia themes, text size and line spacing, immersion (hide text), keyboard shortcuts (Space, ←, →, R, Enter, + for more time, T for the translation), skip link and screen-reader announcements, phone and desktop layouts.

See [KNOWN_ISSUES.md](KNOWN_ISSUES.md) for current limits (for example: no MP3 download yet, and iOS stops speech when the screen locks).

## Scientific and pedagogical foundations

Imitatio is a research-informed language-learning application. It draws on findings from second language acquisition, pronunciation instruction, computer-assisted language learning and computer-assisted pronunciation training.

Its approach combines active listening, imitation, repetition, shadowing and self-monitoring to support pronunciation and speaking practice. You work with your own materials, control your pace, and can build a regular speaking habit.

Several of these methods have support in the research literature. For example:
- shadowing and repetition practice have been linked to more comprehensible and fluent speech in small studies (Foote & McDonough, 2017; Shao, Saito & Tierney, 2023);
- pronunciation instruction is generally effective (Lee, Jang & Plonsky, 2015);
- spreading practice over time helps second-language learning (Kim & Webb, 2022).

Most studies are small, use read-aloud tasks, and none tested Imitatio. **The educational effectiveness of Imitatio as an integrated application has not yet been established.** The aim is to be easily understood and confident, not to lose an accent.

- In the app: *Settings → Learning methods and scientific foundations*.
- Details, evidence matrix and limitations: [docs/SCIENTIFIC_FOUNDATIONS.md](docs/SCIENTIFIC_FOUNDATIONS.md).
- References with DOIs: [docs/REFERENCES.bib](docs/REFERENCES.bib).
- How the practice is designed: [docs/PEDAGOGICAL_DESIGN.md](docs/PEDAGOGICAL_DESIGN.md).
- How it could be evaluated: [docs/VALIDATION_PLAN.md](docs/VALIDATION_PLAN.md).

## Using it

1. Open the app (see *Run locally* below, or a deployed address once approved).
2. **Install it** for quick access and offline use:
   - Chrome/Edge (Mac, Windows, Android): the install icon in the address bar, or menu → *Install Imitatio*.
   - Safari on iPhone/iPad: Share → *Add to Home Screen*. Safari on Mac: File → *Add to Dock*.
3. Get good voices: Settings → Voices → *How to add better voices*. On Apple devices download "Premium" or "Enhanced" voices; on Windows use Edge's "Natural" voices or add voices in Settings → Speech.
4. **My Library → New text** or **Import file**, check the language, save, and press play.

Your data stays in this browser on this device. Make backups regularly in **Settings → Backups**:
- **Backup without audio** (.json): texts, positions, marks, practice history and settings. Small.
- **Complete backup** (.zip): all of the above plus your recordings and imported audio. It contains your voice: keep it private.

**Restore backup** accepts either file. If a restore fails, nothing is changed.

## Run locally

Requirements: [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
npm run dev          # development server at http://localhost:5173
```

Production build (what you would deploy):

```bash
npm run build        # type-checks, then builds to dist/
npm run preview      # serves dist/ at http://localhost:4173
```

To open it on your phone from your computer during development, run `npm run dev -- --host` and visit the printed network address (microphone and installation need HTTPS or `localhost`; use a deployed HTTPS address on phones).

## Tests

```bash
npm test                 # unit tests (Vitest)
npm run test:coverage    # unit tests with a coverage report (coverage/index.html)
npm run test:repeat -- 20   # unit tests 20 times in shuffled order; failures go to test-logs/
npm run build:preview    # preview build (own app name, banner) in dist-preview/: docs/PREVIEW.md
npm run build && npm run test:e2e   # browser tests (Playwright; uses Chrome)
```

The first Playwright run may need `npx playwright install chromium` (or set `CHROME_PATH` to a Chrome binary). See [TESTING.md](TESTING.md) for what is covered, and for running the suite in WebKit and Firefox.

**Testing on real devices:** open `testing/imitatio-test-workbook.html` in a browser. It is an interactive checklist that saves results locally and exports CSV or JSON. Practice texts in every supported language are in [`demo/`](demo/).

## Deploy (static hosting; nothing runs on a server)

The `dist/` folder is a complete static site. Any HTTPS static host works:

- **GitHub Pages:** build with `BASE_PATH=/imitatio/ npm run build` (or keep the default relative base `./`), then publish `dist/` with the Pages action or the `gh-pages` branch.
- **Netlify / Cloudflare Pages:** build command `npm run build`, output directory `dist`.

Deployment makes the app public; it is not done without the owner's approval (see DECISIONS.md D4).

## Project documents

| File | Purpose |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Technical architecture, engine comparison, data model |
| [DECISIONS.md](DECISIONS.md) | Decisions awaiting approval and decisions taken |
| [ROADMAP.md](ROADMAP.md) | Phases and measurable acceptance criteria |
| [TASKS.md](TASKS.md) | Done, waiting, next |
| [TESTING.md](TESTING.md) | Test procedures, results, device checklist |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | Limitations and unimplemented features |
| [CHANGELOG.md](CHANGELOG.md) | Version history |
| [docs/ASSESSMENT.md](docs/ASSESSMENT.md) | Assessment of the original app and materials |
| [docs/SCIENTIFIC_FOUNDATIONS.md](docs/SCIENTIFIC_FOUNDATIONS.md) | Research basis, evidence matrix, limitations |
| [docs/REFERENCES.bib](docs/REFERENCES.bib) | Verified bibliography |
| [docs/PEDAGOGICAL_DESIGN.md](docs/PEDAGOGICAL_DESIGN.md) | Practice modes, guided routine, timing and review logic |
| [docs/VALIDATION_PLAN.md](docs/VALIDATION_PLAN.md) | Technical, expert, usability and effectiveness validation plan |
| [docs/VALIDATION_REPORT.md](docs/VALIDATION_REPORT.md) | Validation actually completed so far |
| [docs/MANUAL_TEST_CHECKLIST.md](docs/MANUAL_TEST_CHECKLIST.md) | Step-by-step checks for real devices, voices and microphones |
| [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) | Variables in the activity export |
| [docs/TECHNICAL_ASSESSMENT.md](docs/TECHNICAL_ASSESSMENT.md) | Pre-release technical review: findings, fixes, remaining risks |
| [docs/RELEASE_READINESS.md](docs/RELEASE_READINESS.md) | Release gates: experimental release vs effectiveness claims |
| [docs/REFERENCE_ACQUISITION.md](docs/REFERENCE_ACQUISITION.md) | Publications still to obtain, open-access copies, claims to check |
| [testing/imitatio-test-workbook.html](testing/imitatio-test-workbook.html) | Interactive manual test workbook (64 tests by priority) |
| [demo/](demo/) | Practice and test texts in all supported languages |

## Project structure

```
src/core      segmentation, clean-up, timing, practice sequencer (pure, tested)
src/extract   PDF, DOCX, EPUB, Markdown, TXT, CSV → text
src/audio     device voices, imported-audio playback, microphone, cue tone
src/storage   IndexedDB library, progress, recordings, review queue, sessions, imported audio, backup
src/ui        screens and components
tests/        unit and end-to-end tests, fixtures
legacy/       original Imitatio v1
```

## Privacy

Imitatio has no server, analytics, cookies or accounts. Files are read in your browser and nothing is uploaded by Imitatio. The microphone is used only when you turn on recording or press Record, and is released when you pause. Voices the browser reports as "online" are speech services of your browser or system vendor: the text being read is sent to them, and Imitatio cannot control what they do with it. Choose a local voice for private material. Exports and backups happen only when you ask for them.

## License

MIT, for the code and the documentation: see [LICENSE](LICENSE). Copyright (c) 2026 Danilo Tedesco.

The bundled third-party libraries keep their own licences (MIT, ISC, BSD-2-Clause, Apache-2.0 and others); their notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
