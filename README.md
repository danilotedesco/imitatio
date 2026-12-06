# Imitatio

**Listen. Imitate. Improve.**

Imitatio turns your own texts into listening, repetition and shadowing practice. Import a book chapter, an article or your notes, choose a language, accent and voice, and practise sentence by sentence: listen, wait for your turn, repeat aloud, and move on, at your own pace.

It is a **local-first, installable web app**: it starts instantly, works offline, and keeps your documents and recordings on your device. There is no server, no account and no cost.

> Version 0.1.0 (MVP). The original Imitatio (v1) is preserved at tag `v1-original` and in [`legacy/`](legacy/).

## What it does

- **Your material:** paste text, or import PDF, Word (.docx), EPUB, Markdown, TXT, or CSV prompt/response lists (the v1 flashcard format). Review and edit the text before saving; optionally remove page numbers, running headers, citation markers and the reference list.
- **Units:** practise by phrase, sentence or paragraph. Chapters come from headings, DOCX and EPUB.
- **Languages and accents:** English (US, UK), French, Italian, Spanish (Spain, Latin America), Portuguese (Brazil, Portugal), German, and Latin (Italian-voice approximation, clearly labelled). Choose and preview any voice installed on your device.
- **Modes:**
  - *Listen*: continuous reading with the current sentence highlighted.
  - *Repeat*: hear a sentence, then repeat it during a pause with a visible countdown.
  - *Shadow*: speak along with the voice, with a get-ready countdown.
- **Timing you control:** fixed pause, adaptive pause (measured audio length × multiplier, with minimum and maximum), or manual; repetitions; automatic or manual progression; speed 0.5×–1.5×; optional tone when it is your turn.
- **Recording (optional):** record yourself during your turn or while shadowing, then play the original, your recording, or both. Recordings stay on the device and can be deleted.
- **Progress:** position and practised sentences are saved per document; daily goal, 14-day chart, listening and speaking-practice time, history. No invented pronunciation scores.
- **Comfort:** light, dark and sepia themes, text size and line spacing, immersion (hide text), keyboard shortcuts (Space, ←, →, R, Enter), phone and desktop layouts.

See [KNOWN_ISSUES.md](KNOWN_ISSUES.md) for current limits (for example: no MP3 download yet, and iOS stops speech when the screen locks).

## Using it

1. Open the app (see *Run locally* below, or a deployed address once approved).
2. **Install it** for quick access and offline use:
   - Chrome/Edge (Mac, Windows, Android): the install icon in the address bar, or menu → *Install Imitatio*.
   - Safari on iPhone/iPad: Share → *Add to Home Screen*. Safari on Mac: File → *Add to Dock*.
3. Get good voices: Settings → Voices → *How to add better voices*. On Apple devices download "Premium" or "Enhanced" voices; on Windows use Edge's "Natural" voices or add voices in Settings → Speech.
4. **My Library → New text** or **Import file**, check the language, save, and press play.

Your data stays in this browser on this device. Use **Settings → Your data → Export backup** regularly.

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
npm test             # unit tests (Vitest)
npm run build && npm run test:e2e   # browser tests (Playwright; uses Chrome)
```

The first Playwright run may need `npx playwright install chromium` (or set `CHROME_PATH` to a Chrome binary). See [TESTING.md](TESTING.md) for what is covered and the manual device checklist.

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

## Project structure

```
src/core      segmentation, clean-up, timing, practice sequencer (pure, tested)
src/extract   PDF, DOCX, EPUB, Markdown, TXT, CSV → text
src/audio     device voices, microphone, cue tone
src/storage   IndexedDB library, progress, recordings, statistics, backup
src/ui        screens and components
tests/        unit and end-to-end tests, fixtures
legacy/       original Imitatio v1
```

## Privacy

Imitatio has no server, analytics, cookies or accounts. Files are read in your browser. The microphone is used only when you turn on recording. Some browser voices labelled "online" are provided by your browser vendor over the internet; device voices work offline.

## License

Not yet chosen (decision D3 in DECISIONS.md). Until then, all rights reserved by the author. Third-party libraries keep their own licences (MIT, ISC, BSD-2-Clause, Apache-2.0).
