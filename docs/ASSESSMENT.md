# Project status assessment (2026-12-06)

This is the assessment made before Imitatio v2 development started. It covers the uploaded materials, the original application, contradictions between requirements, and what was missing.

## 1. Materials reviewed

| Material | Content | Notes |
|---|---|---|
| `imitatio.zip` (330 MB) | Full copy of the original repository with Git history (58 commits, `main` at `f8622f9`, 6 `copilot/*` branches) | About 99% of the size is committed Python virtual environments (`venv/`, `.venv/`, `backend/venv`, plus accidental ones named `#`, `time`, `only`, `first`) and `node_modules`. |
| `Untitled document.pdf` | 8-page specification: "Imitatio — Personal Language Learning and Shadowing Application" | The current product vision. |
| Project brief (older) | Audiobook-style text-to-speech reader (Home / Library / Import / Audio Player / Settings) | Superseded by the PDF and the 2026-12-06 message where they differ (see §4). |
| Kickoff message (2026-12-06) | Workflow, MVP priorities, documentation and quality rules | Governs process. |

## 2. The original application (v1)

**Purpose.** "Audio Imitatio Protocol" flashcards: a CSV of prompt/response pairs (e.g. English → Latin) is played as *prompt → pause → response (× N)*, either live in the browser or exported as a single MP3.

**Architecture.**

| Part | Technology | Role |
|---|---|---|
| `vite-app/` | React 18 + Vite 5, single 688-line `App.jsx`, PapaParse | CSV upload/editing, browser playback via Web Speech API, MP3 export by calling the backend |
| `backend/` | Flask + `edge-tts` + `pydub` + `imageio-ffmpeg` + `pandas` | `/synthesize` (CSV → combined MP3), `/synthesize_text`, `/synthesize_combined` |
| Hosting | GitHub Pages (frontend, via Actions) + Render free tier (backend) | |
| `static/` | Stand-alone HTML demo and a voice test page | |

**Strengths worth keeping.**
- The core pedagogy: prompt → imitation pause → repeated prompt, with configurable pauses and repetitions.
- Per-language voice mapping and the practical decision to approximate Latin with an Italian voice.
- Browser speech for instant playback with no server.
- The CSV pair format (kept: CSV import still works and becomes prompt/response pairs).

**Problems and limitations.**
1. **Cold starts.** The Render free tier sleeps after inactivity; the first MP3 export waited roughly 30–60 s. Any always-needed backend repeats this.
2. **`edge-tts` is an unofficial client** of Microsoft Edge's online Read Aloud service. It is free and sounds very good, but it has no service guarantee, can break or be blocked at any time, needs a server (CORS), and sends all text to Microsoft.
3. **Repository hygiene.** Virtual environments, `node_modules`, logs, a `server.pid`, `.DS_Store` files and build output were committed; that is why the archive is 330 MB.
4. **Monolithic UI.** All logic in one component; no tests; no persistence beyond the theme.
5. **Dead or inconsistent pieces.** Two Vite configs (root and `vite-app/`), a `.env.production` using a Create-React-App variable name that Vite ignores, `README` sections describing providers (Google, Polly, eSpeak, gTTS) that the code no longer uses, `WHATS_NEXT.md` describing a restored placeholder `App.jsx`.
6. **No document import** (only CSV), no library, no progress saving, no recording, no offline support, no mobile layout work.
7. **Heavy backend dependencies** for small jobs (pandas to read a two-column CSV; ffmpeg for concatenation).
8. **No license file.**

**Local uncommitted change found in the archive:** `backend/requirements.txt` differs from the last commit (dependency list edits). It is preserved in the original archive in the project folder; v2 does not need it.

## 3. What v2 reuses

- The protocol (play → timed practice window → repeat → advance), now generalised and driven by measured audio duration.
- Web Speech API playback, rewritten with error handling, voice ranking and watchdogs.
- The language/voice mapping idea, including Italian-for-Latin, now labelled honestly in the UI.
- CSV pair import (columns `part1/part2`, `english/latin`, etc.).
- Light/dark themes (plus sepia).

Not carried over: the Flask/Render backend, `edge-tts`, pandas/pydub/ffmpeg, MP3 export (comes back in Phase 2 with a local engine; see DECISIONS.md D2).

## 4. Contradictions and how they were resolved

| Topic | Conflict | Resolution |
|---|---|---|
| Product focus | Older brief: audiobook reader. PDF + kickoff message: language lab. | Language lab is the product; "Listen" mode covers continuous reading. |
| Navigation | Brief: Home / Library / Import / Audio Player / Settings. PDF: Home / My Library / Practice / Progress / Settings. | PDF navigation. Import lives inside My Library. |
| MVP scope | PDF Phase 1 lacks library and recording; the kickoff MVP list includes library; the workflow mentions optional recording. | MVP includes library, progress, shadowing and basic recording/compare (cheap and private with MediaRecorder). |
| MP3 download / offline audio / background playback | Requested, but system speech (Web Speech API) produces no audio file and stops when iOS locks the screen. | Needs a local neural engine (Phase 2) or native wrapper (Phase 4). Documented in KNOWN_ISSUES.md. |
| Shadowing with an adjustable delay | Needs control over the audio buffer. | MVP: speak-along with get-ready countdown and gaps. True delayed playback arrives with generated audio (Phase 2). |
| Latin pronunciation | Requested "where compatible voices are available". | No natural Latin voices exist. Italian approximation, clearly labelled; eSpeak-based classical Latin considered for Phase 2 (decision D5). |
| "Local only" vs. best voices | The best free voices (Edge "Natural", Google online voices) are cloud services. | Default is device voices; online browser voices are marked "online" in the voice picker. |

## 5. Missing materials or information

Nothing blocks the MVP. Useful later:
- **Which devices you use most** (Mac + iPhone? Windows + Android?): voice quality differs a lot per platform and decides which engine to prioritise in Phase 2.
- **Typical documents** (a sample PDF and EPUB you actually study with) to tune extraction and clean-up.
- **For app-store distribution (Phase 4):** an Apple Developer account (US$99/year) for iOS/macOS; a Google Play account (US$25 once) for Android. Not needed for the PWA.
- **License choice** (decision D3).

## 6. Recommended architecture (summary)

Local-first, installable Progressive Web App, with no backend: React + TypeScript + Vite; IndexedDB for documents, progress and recordings; a pluggable speech-engine interface whose first engine is the device's own voices (Web Speech API). See ARCHITECTURE.md for the comparison of options and trade-offs, and DECISIONS.md for the decisions that need your approval.
