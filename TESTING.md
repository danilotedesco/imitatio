# Testing

## How to run

```bash
npm run typecheck                     # TypeScript, no emit
npm test                              # unit tests
npm run build && npm run test:e2e     # end-to-end (Chrome; desktop + mobile projects)
SCREENSHOTS=/tmp/shots npx playwright test screens --project desktop   # optional screenshots for visual review
npm run test:coverage                 # unit tests with a coverage report (coverage/index.html)
testing/cross-engine/run.sh firefox webkit webkit-tall webkit-iphone   # same e2e tests in Firefox and WebKit (Playwright 1.48 in a temporary folder; needs a prior build)
```

Human testing on real devices: open `testing/imitatio-test-workbook.html` in any browser (no server needed). Demo texts for each language are in `demo/texts/`.

## Automated tests

Without a downloaded Playwright browser, point Playwright at an installed Chrome, e.g. on macOS:
`CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npx playwright test`.

### Unit tests (Vitest), `tests/unit/`: 147 tests (v0.2.0)

v0.2 added `engine`, `review`, `session`, `storage` (fake IndexedDB migration and backup), `voices`, `language` (jsdom; multilingual, clean-up, script text, 1 MB input), `guided`, `researchExport` and `clips` test files. The original 54 tests are unchanged apart from adding `prepSeconds: 0` to `WaitSettings` objects (required by the new type; reproduces the old formula exactly).

| Area | What is checked |
|---|---|
| Sentence splitting | English, Spanish (¿¡, Sra.), Portuguese (Dr., Profa.), German ordinals ("3. Oktober"), Latin; abbreviations and initials (J. R. R.); quotes; decimals; ellipses |
| Phrases / paragraphs / chapters | Clause splitting with merging of tiny pieces; `# ` headings; prompt/response pairs; stable unique segment ids |
| Clean-up | Line joining and hyphenation, page numbers, running headers across pages, citation markers, references section |
| Timing | Fixed, adaptive (× multiplier, min/max clamp), manual |
| Practice sequencer (deterministic fake clock and speaker) | Step plans per mode; wait = measured audio × 1.5; clamping; fixed; manual continue; repetitions; manual progression; skip countdown; pause keeps remaining time; pause during playback replays; next/prev/repeat while running; navigation while paused; speech error → readable message; prompt spoken first in prompt language; recording during the practice window; cue; rate affects audio and therefore the adaptive wait |
| Extraction | Real fixture files: PDF (Chrome-generated, 2 pages, with citations), DOCX (headings + Portuguese), EPUB (spine order, title, chapters), CSV (v1 format, column choice), Markdown, UTF-8/Windows-1252 decoding, unsupported and damaged files |

### End-to-end tests (Playwright + Chrome), `tests/e2e/`: 35 tests + 1 on-demand screenshot test

v0.2 scenarios (`learning.spec.ts`, `layout-mobile.spec.ts`):

| Test | Result |
|---|---|
| +5 s extends the turn; Continue while paused moves on | ✅ |
| Repeated play presses and mode switches never queue two utterances | ✅ |
| Full guided routine (8 steps) incl. recording with microphone released, marking, session in Progress | ✅ |
| Mark → Review → Review today → Practise due → rate → rescheduled → remove | ✅ |
| Progress shows Measured/Estimated; CSV and JSON exports contain no text | ✅ |
| Optional reflection saved and shown | ✅ |
| Backup (v2) → delete everything → restore incl. review items | ✅ |
| Recording practice: microphone tracks ended on pause | ✅ |
| Denied microphone: explained, recording stays off | ✅ |
| pt-PT other-accent label; online French voice disclosure | ✅ |
| `<img onerror>` / `<script>` in an imported TXT are not executed | ✅ |
| Generated WAV import → split → practise clip with real `<audio>` | ✅ |
| Skip link, accessible names, Space and `+` keys, live "Your turn" / "Paused." | ✅ |
| Review and About open offline | ✅ |
| Phone viewport: no horizontal scroll on Practice, Guided, Review, About, Progress, Settings, Home | ✅ |

v0.1 scenarios (unchanged):

Speech is replaced by a deterministic fake engine that "speaks" for a time proportional to the text length and fires real start/end events. The microphone is Chrome's fake device.

| Test | Result |
|---|---|
| Paste → review → save → first sentence shown; "Dr." not split | ✅ |
| Repeat mode: real wait measured in the browser is within −0.4 s / +1.5 s of audio × 1.5, then auto-advance | ✅ |
| Pause in countdown freezes the number; resume continues without replaying audio | ✅ |
| Manual pause waits until Enter | ✅ |
| 2 repetitions play the sentence twice | ✅ |
| Position persists after reload; Home shows "Continue" | ✅ |
| Listen mode highlights and advances; chapter navigation | ✅ |
| Speed is passed to the engine | ✅ |
| Shadowing with recording; compare buttons; delete recording | ✅ |
| Immersion hides and reveals text | ✅ |
| Library edit (practised count resets for changed text) and delete | ✅ |
| Missing voice: warning at import, clear error on play | ✅ |
| Statistics recorded and shown on Progress | ✅ |
| Import PDF with citation clean-up | ✅ |
| Import DOCX with chapters; Portuguese detected | ✅ |
| Import EPUB; title and Italian detected | ✅ |
| Import v1 CSV pairs; prompt shown; Latin approximation note | ✅ |
| Unsupported `.doc` and damaged PDF → readable errors | ✅ |
| Mobile (Pixel 7 viewport): bottom navigation, no horizontal scroll, play button visible, practice runs | ✅ |
| Offline: app reloads and imports a PDF with the network off (service worker) | ✅ |

### Results log

| Date | Version | Unit | E2E | Notes |
|---|---|---|---|---|
| 2026-12-06 | 0.1.0 | 54/54 ✅ | 20/20 ✅ | Linux, Chrome for Testing 158, Node 22 |
| 2026-12-06 | 0.1.0 (baseline re-run) | 54/54 ✅ | 20 ✅, 1 skipped (screenshots) | macOS 12.7.6, Chrome 150, Node 24.13 |
| 2026-12-06 | 0.2.0 | 147/147 ✅ | 35 ✅, 1 skipped (screenshots) | macOS 12.7.6, Chrome 150, Node 24.13; details in docs/VALIDATION_REPORT.md |
| 2026-12-06 | 0.2.0 RC2 (pre-release review) | 178/178 ✅ | 37 ✅, 1 skipped (screenshots) | Chrome 150. One unit run showed 1 unreproduced failure (VALIDATION_REPORT §0.2). Coverage: 38% statements overall, `core` 93% |
| 2026-12-06 | 0.2.0 RC2, other engines | — | Firefox 131: 33 ✅ 1 ✘; WebKit 18.0 (1280×1600): 25 ✅ 9 ✘; WebKit iPhone emulation: 2 ✅ 1 ✘ | Playwright 1.48. Every failure classified in VALIDATION_REPORT §0.3: automation limits, one test-harness defect (fixed), one real private-storage behaviour (handled) |

Not executed: physical devices, Safari on iOS or macOS, real voices and microphones, screen readers.

## Manual device checklist (needs real hardware)

The full v0.2 checklist is [docs/MANUAL_TEST_CHECKLIST.md](docs/MANUAL_TEST_CHECKLIST.md). The short v0.1 list below remains valid.

Automated tests cannot judge real voices, real microphones, or iOS/Android audio behaviour. Please try these on your devices and note the result in this table.

1. Open the app; install it (Add to Home Screen / Install).
2. Settings → Voices: are voices listed for the languages you need? Preview one.
3. Open a sample text (Home) in your target language; press play in **Repeat** mode.
   - Does speech start on the first tap? Does the countdown start right after the sentence ends?
   - Does the pause length feel proportional to the sentence?
4. Pause during the countdown, wait, resume. Pause during speech, resume (the sentence restarts).
5. Turn on recording (Settings in the practice screen) and allow the microphone. Speak during your turn. Play **My recording** and **Compare**.
6. Switch to **Listen** and let it read a few sentences. Lock the screen: what happens? (Expected on iOS: speech stops.)
7. Import a real PDF and an EPUB you study with. Is the text order correct? Do the clean-up options help?
8. Close the app, reopen it: is your position kept?
9. Turn on airplane mode and reopen the installed app.

| Device / browser | Voices OK | Timing OK | Recording OK | Offline OK | Notes |
|---|---|---|---|---|---|
| Mac + Safari | | | | | |
| Mac + Chrome | | | | | |
| iPhone + Safari (installed) | | | | | |
| iPad + Safari | | | | | |
| Windows + Edge | | | | | |
| Android + Chrome | | | | | |
