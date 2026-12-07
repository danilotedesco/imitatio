# Architecture

Imitatio v2 is a **local-first Progressive Web App**: static files, no backend server, all data in the browser's own storage on the device. It installs to the home screen or dock on macOS, Windows, iOS/iPadOS and Android, and works offline after the first visit.

## 1. Options compared

| | **A. Local-first PWA** (chosen) | B. Cross-platform native (Flutter / React Native) | C. Keep the web app + backend (Flask on Render or similar) |
|---|---|---|---|
| Platforms | All five from one codebase; installable | All five, separate builds per store | Web only |
| Startup | Instant (cached by service worker) | Fast | Cold starts on free hosting (30–60 s) |
| Offline | Yes (app, documents, recordings) | Yes | No |
| Speech | Device voices (Web Speech API); local neural engines via WebAssembly (Phase 2) | Native OS voices; native neural engines | Server-side engines |
| Background audio on iOS | Limited (speech stops when the screen locks; mitigated with a wake lock) | Full | Limited |
| Microphone | MediaRecorder (all modern browsers, iOS ≥ 14.3) | Full | Same as A |
| Privacy | Everything stays on the device | Same | Text is sent to the server |
| Running cost | Free static hosting | Store fees (Apple US$99/year) | Server costs or cold starts |
| Effort | Lowest | Highest (two UI toolkits to learn, store reviews) | Medium, plus operations |

**Why A.** It meets the priorities directly (fast start, offline, local storage, privacy, zero running cost, open source) and removes the cold-start problem by removing the server. Its known gaps (iOS background audio, file-based audio export) can be closed later without a rewrite: **Capacitor** can wrap the same web code as native iOS/Android apps and **Tauri** as small desktop apps, adding native audio sessions where needed (Phase 4).

## 2. Speech engines

The practice engine talks to a small `Speaker` interface (`speak(text, {lang, rate, clip?}, signal) → {durationMs}`), so engines are interchangeable. Two implementations exist: `WebSpeechSpeaker` (device voices) and `ClipSpeaker` (`src/audio/clipSpeaker.ts`), which plays a time interval of an imported human recording through one `<audio>` element (gesture unlock for iOS; playback that stops on its own is resumed once and otherwise reported).

| Engine | Quality | Offline | Cost / licence | Languages | Status |
|---|---|---|---|---|---|
| **Device voices** (Web Speech API) | Good to excellent on Apple "Premium/Enhanced", Windows/Edge "Natural", Android Google voices; poor on some Linux/Chromium setups | Mostly (online voices are labelled) | Free; OS-provided | All required, except Latin (Italian approximation) | **MVP** |
| **Piper** (neural, ONNX, runs in the browser via WebAssembly) | Good, consistent across devices | Yes, after downloading a voice (≈ 20–75 MB each) | Free; code MIT, uses eSpeak-NG (GPL-3.0) for phonemes; voice licences vary | en-US, en-GB, pt-BR, pt-PT, es, fr, it, de (no Latin) | Phase 2 candidate (decision D2/D3) |
| **Kokoro-82M** (kokoro-js) | Very natural | Yes (≈ 80–300 MB model) | Apache-2.0 model; phonemizer is eSpeak-based (GPL) | English is mature; es/fr/it/pt-BR less so | Evaluate in Phase 2 |
| **eSpeak-NG** | Robotic but phonetically precise; has Latin | Yes | GPL-3.0 | Many, including Latin | Possible Latin option (D5) |
| Cloud engines with your own key (Azure, Google, ElevenLabs, OpenAI) | Excellent | No | Paid per character | All | Optional, later, opt-in only |
| `edge-tts` (used by v1) | Excellent | No | Free but unofficial; needs a server | All | Not used (see D2) |

Generated audio from a local neural engine (Piper/Kokoro) is what unlocks MP3/WAV download, exact-delay shadowing, background playback through an `<audio>` element, and offline replay of generated audio.

## 3. How timing works

1. The engine plays a segment and measures its real duration from the speech engine's **start** and **end** events (not an estimate).
2. The practice window is computed from that measurement (`src/core/timing.ts`):
   - fixed: *N* seconds;
   - adaptive: `duration × multiplier + preparation`, clamped to [min, max] (a design choice; see docs/PEDAGOGICAL_DESIGN.md §4);
   - manual: wait for Continue / Enter.
3. Countdowns use `performance.now()`; the on-screen ring is drawn from the same start time, so it never drifts from the real timer.
4. Pausing during a countdown keeps the remaining time. Pausing during playback restarts that playback on resume, because speech engines cannot reliably resume mid-utterance (Chrome and Android `pause()` are unreliable).
5. Watchdogs cover engines that never fire start/end events (a known Chrome bug), and text over ≈ 220 characters is chunked to avoid Chrome's ~15-second cut-off.

The sequencer (`src/core/practice.ts`) turns each segment into an explicit list of steps (`prompt → lead-in → play → wait → gap → await-next`), which is pure, unit-tested, and makes pause/resume/skip/repeat predictable.

Robustness rules (v0.2):
- every run has an id and an `AbortController`; continuations from an older run are ignored, and starting a run aborts the previous one, so there are never two playbacks at once;
- a timed step can be extended (`extend(ms)`, the "+5 s" button) or ended (`continue()`), including while paused;
- changing settings while paused rebuilds the step plan from the start of the current segment;
- the recorder is released (microphone off) whenever the engine pauses, stops or finishes;
- a microphone request still pending when the recorder is closed is cancelled, and a stream that arrives later is stopped at once (`MicRecorder` generation counter); the engine also cancels a recorder that finishes starting after its run was replaced.

Bilingual reading (`src/core/align.ts`, v0.3): the practice text and its optional translation are both split into sentences (the translation by punctuation, by the sentence marks of scripts without capitals, or one per line). A dynamic programme adapted from Gale & Church (1993) pairs runs of practice sentences with runs of translation sentences ("rows": 1–1, 1–0, 0–1, 2–1, 1–2, 2–2, 3–1, 1–3) from their lengths and shared words, anchored on matching chapters and paragraphs and limited to a band around the diagonal; see [docs/ALIGNMENT.md](docs/ALIGNMENT.md) for what follows the paper and what differs. Every row has a status (checked, automatic, approximate, unmatched) shown in practice and in Check alignment. Segments carry a character `offset` in their paragraph, so any phrase, sentence or paragraph finds the sentences it overlaps and therefore its rows. A learner's correction is stored with the sentence ids of both texts and the rows they checked; after an edit, an ordered diff keeps the rows whose sentences are unchanged and re-aligns only the gaps (`remapAlignment`). Text and translation visibility are independent settings (`practice.hideText`, `showTranslation`, `immersionTranslation`), and `translationLayout` places the translation beside or below the text on large screens. The translation never reaches the `Speaker`.

Changing the unit (phrase / sentence / paragraph) maps the current position by section, paragraph and offset (`mapPosition`), remembering the original offset so a round trip returns to the same phrase. If practice was running it continues from there; an automatic recording finishes first.

Guided practice (`src/core/guided.ts`) derives ordinary engine settings for each step of a routine, so it adds no second engine. Review sessions feed the engine only the due segments.

## 4. Code layout

```
src/
  core/           Pure logic (no DOM): types, languages, segmentation, translation alignment, clean-up, timing, practice sequencer,
                  guided routine, review scheduling, session tracking, audio clips, activity export
  extract/        File → text: TXT, Markdown, CSV pairs, DOCX (mammoth), EPUB (fflate + DOMParser), PDF (pdf.js)
  audio/          Web Speech speaker, imported-audio (clip) speaker, microphone recorder, cue tone, blob playback
  storage/        IndexedDB (idb): documents, progress, recordings, daily statistics, backup/restore
  ui/             React screens and components
  settings.ts     User preferences (localStorage)
  pwa.ts          Service-worker registration with an update prompt (no automatic reload during practice)
  router.ts       Hash router (works on any static host and offline)
tests/unit/       Vitest: segmentation, clean-up, timing, sequencer, extraction (real PDF/DOCX/EPUB/CSV)
tests/e2e/        Playwright: full flows in Chrome, desktop and mobile layouts, offline
legacy/           The original v1 application, unchanged
```

## 5. Data model (IndexedDB `imitatio`, version 2)

| Store | Key | Content |
|---|---|---|
| `docs` | id | title, text, language, prompt language, source kind/file name, timestamps; for audio documents also `clips` (start/end/optional transcript) and `media` (MIME, size, duration); from v0.3 optionally `translation` (language, text, source, `split: 'lines'`, corrected alignment with sentence ids and checked rows) |
| `progress` | docId | unit level, current index, practised segment ids, mode |
| `recordings` | `docId:segmentId` | latest take (Blob), MIME type, duration |
| `daily` | `YYYY-MM-DD` | listening ms, speaking-practice ms (estimate), segments; from v2 also plays, recorded ms, review ratings |
| `review` *(v2)* | `docId:segmentId` | marked segment: text, language, learner label, ladder step, due date, last rated, days rated |
| `sessions` *(v2)* | id | one practice session: modes, measured times, counts, settings, app version, optional reflection |
| `media` *(v2)* | docId | imported audio file (Blob) |

**v0.3** adds no store and no version: the optional `translation` field lives inside the document object, so older documents are unchanged and 0.2 keeps the field when it restores or edits such a document (tested).

**Migration.** The upgrade runs by `oldVersion` and only *adds* stores, so v1 data is kept unchanged (unit test with fake IndexedDB). An open 0.2 tab closes its connection when another tab needs to upgrade (`blocking`). Version 0.1 has no such handler, so an open 0.1 tab blocks the upgrade until it is closed. The new tab then shows "Imitatio is open in another tab…" (`blocked` → `onDatabaseBlocked`) instead of waiting silently; tested in real Chrome. A downgrade is impossible: a 0.1 build cannot open a version-2 database, so releases must fix forward. Deleting a document also deletes its recordings, progress, review items and media.

Document text is plain text with two conventions: lines starting with `# ` are chapter titles, and a paragraph `target || prompt` is a prompt/response pair (from CSV). Segment ids are hashes of their text, so progress survives re-segmentation and small edits elsewhere.

Settings live in `localStorage` (`imitatio.settings.v1`; new fields are filled with defaults on load). Backups (format version 2) export documents, progress, statistics, review items and sessions as JSON; recordings and imported audio are excluded to keep files small. Version-1 backups can still be imported; restoring merges and never lowers counters.

The activity export (`src/core/researchExport.ts`) is a separate, text-free CSV/JSON file described in docs/DATA_DICTIONARY.md.

## 6. Dependencies (runtime)

| Package | Why | Licence |
|---|---|---|
| react, react-dom | UI | MIT |
| idb | Small promise wrapper for IndexedDB | ISC |
| pdfjs-dist (legacy build) | PDF text; legacy build supports older iOS Safari | Apache-2.0 |
| mammoth | DOCX → HTML | BSD-2-Clause |
| fflate | Unzip EPUB | MIT |
| papaparse | CSV | MIT |

Heavy libraries (pdf.js, mammoth, papaparse) are loaded only when a file of that type is imported. Dev tooling: Vite, TypeScript, Vitest, Playwright, vite-plugin-pwa (Workbox).

## 7. Privacy and security

- No server, analytics, cookies or accounts. Files are read in the browser and never uploaded.
- The microphone opens only when the user turns on recording or presses Record, and is released on pause, stop and finish; recordings stay in IndexedDB and can be deleted per segment or all at once. If the browser refuses to store a recording (full storage; Safari private browsing cannot store audio Blobs), the take stays playable on the page and the learner is told it was not saved.
- Imported text is rendered as text (React escaping); no imported HTML is inserted into the page. CSV exports guard against spreadsheet formula injection.
- Voices the browser reports with `localService: false` are remote: the text is sent to the browser or system vendor. The voice picker and Settings label them "online"; Imitatio cannot verify what a vendor does with the text, and makes no unconditional offline or privacy claim for them.
- The service worker uses an update prompt rather than automatic activation, so a new version never reloads the page during practice.
- The app asks the browser for persistent storage to reduce eviction (important on Safari); backups are offered because browsers may still clear site data.

## 8. Deployment

Any static host works (GitHub Pages, Netlify, Cloudflare Pages, or a local folder served over HTTPS). See README.md. Nothing is deployed without approval.

GitHub Pages: the workflow builds with `BASE_PATH=/<repo>/`. With `/imitatio/` the service worker is served at `/imitatio/sw.js` with scope `/imitatio/`, and the app loads offline under that path (checked locally with `vite preview --base /imitatio/`).
