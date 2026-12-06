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

The practice engine talks to a small `Speaker` interface (`speak(text, {lang, rate}, signal) → {durationMs}`), so engines are interchangeable.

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
   - adaptive: `duration × multiplier`, clamped to [min, max];
   - manual: wait for Continue / Enter.
3. Countdowns use `performance.now()`; the on-screen ring is drawn from the same start time, so it never drifts from the real timer.
4. Pausing during a countdown keeps the remaining time. Pausing during playback restarts that playback on resume, because speech engines cannot reliably resume mid-utterance (Chrome and Android `pause()` are unreliable).
5. Watchdogs cover engines that never fire start/end events (a known Chrome bug), and text over ≈ 220 characters is chunked to avoid Chrome's ~15-second cut-off.

The sequencer (`src/core/practice.ts`) turns each segment into an explicit list of steps (`prompt → lead-in → play → wait → gap → await-next`), which is pure, unit-tested, and makes pause/resume/skip/repeat predictable.

## 4. Code layout

```
src/
  core/           Pure logic (no DOM): types, languages, segmentation, clean-up, timing, practice sequencer
  extract/        File → text: TXT, Markdown, CSV pairs, DOCX (mammoth), EPUB (fflate + DOMParser), PDF (pdf.js)
  audio/          Web Speech speaker, microphone recorder, cue tone, blob playback
  storage/        IndexedDB (idb): documents, progress, recordings, daily statistics, backup/restore
  ui/             React screens and components
  settings.ts     User preferences (localStorage)
  router.ts       Hash router (works on any static host and offline)
tests/unit/       Vitest: segmentation, clean-up, timing, sequencer, extraction (real PDF/DOCX/EPUB/CSV)
tests/e2e/        Playwright: full flows in Chrome, desktop and mobile layouts, offline
legacy/           The original v1 application, unchanged
```

## 5. Data model (IndexedDB `imitatio`, version 1)

| Store | Key | Content |
|---|---|---|
| `docs` | id | title, text, language, prompt language, source kind/file name, timestamps |
| `progress` | docId | unit level, current index, practised segment ids, mode |
| `recordings` | `docId:segmentId` | latest take (Blob), MIME type, duration |
| `daily` | `YYYY-MM-DD` | listening ms, speaking-practice ms, segments |

Document text is plain text with two conventions: lines starting with `# ` are chapter titles, and a paragraph `target || prompt` is a prompt/response pair (from CSV). Segment ids are hashes of their text, so progress survives re-segmentation and small edits elsewhere.

Settings live in `localStorage` (`imitatio.settings.v1`). Backups export documents, progress and statistics as JSON (recordings are excluded to keep files small).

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
- The microphone opens only when the user turns on recording; recordings stay in IndexedDB and can be deleted per segment or all at once.
- Online browser voices (e.g. Edge "Natural", Chrome "Google …") send text to the browser vendor; the voice picker labels them "online".
- The app asks the browser for persistent storage to reduce eviction (important on Safari); backups are offered because browsers may still clear site data.

## 8. Deployment

Any static host works (GitHub Pages, Netlify, Cloudflare Pages, or a local folder served over HTTPS). See README.md. Nothing is deployed without approval.
