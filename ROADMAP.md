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

## Phase 2 — Personal learning environment ⏳

- Offline neural voices (Piper in a Web Worker; download/manage voices; cache generated audio in IndexedDB) — depends on D2/D3.
- Generated-audio features: MP3/WAV download, true delayed shadowing (adjustable delay), lock-screen/background playback via `<audio>`, offline replay.
- Classical Latin via eSpeak-NG (D5).
- Saved difficult sentences, bookmarks, vocabulary notes.
- Dictation mode (type what you hear, then compare text).
- Intensive mode (loop one sentence until "got it").
- Audio file import (MP3/WAV/M4A) with playback by time ranges.
- Practice history per document; recordings history (keep more than the latest take, optional).
- Word-level highlighting where the engine reports boundaries.

## Phase 3 — Pronunciation training ⏳

Investigate and only ship what can be validated:
- Speech recognition (Whisper via WebAssembly/WebGPU, on-device) for transcription of imported audio and dictation checking — never presented as a pronunciation score.
- Forced alignment of reference and learner audio; rhythm and pause comparison.
- Pitch-contour (intonation) visualisation of original vs. learner.
- Phoneme-level feedback only with a validated model and per-accent targets.

## Phase 4 — Distribution ⏳

- Public PWA deployment (after approval).
- Capacitor builds for iOS/Android (native background audio, file access), Tauri builds for macOS/Windows.
- Cross-device testing matrix; optional encrypted sync between devices (user-controlled storage).
