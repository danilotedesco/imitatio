# Validation report

Only validation that has actually been carried out is reported here. What has not been done is listed as **outstanding**. The plan for the outstanding parts is in [VALIDATION_PLAN.md](VALIDATION_PLAN.md).

| Area | Status |
|---|---|
| Technical: automated tests in Chrome (engine level) | **Completed** for v0.2.0 (details below) |
| Technical: other browser engines (Firefox, WebKit/Safari) | **Outstanding**: not executed |
| Technical: physical devices (iPhone, iPad, Android, Windows, Mac Safari) | **Outstanding**: not executed |
| Real voices and real microphones | **Outstanding**: not executed |
| Accessibility | **Partly completed**: automated checks only; no screen-reader session |
| Expert pedagogical review | **Outstanding**: not started |
| Usability evaluation | **Outstanding**: not started |
| Educational effectiveness | **Outstanding**: no study conducted; **Imitatio's effectiveness is not validated** |

---

## 1. Technical validation, v0.2.0 (6 December 2026)

### Environment

| Item | Value |
|---|---|
| OS | macOS 12.7.6 (x86_64) |
| Node / npm | 24.13.0 / 11.6.2 |
| TypeScript | 7.0.2 |
| Vite | 8.4.1 |
| Vitest | 5.1.2 |
| Playwright | 1.65.2 |
| Browser | Google Chrome 150.0.7871.125 (system install, `CHROME_PATH`) |
| Branch | `research-informed` (from `v2` at 0261cf3) |

### Commands and results

Commands are the scripts in `package.json`.

| Command | Baseline (v0.1.0, 0261cf3) | Final (v0.2.0) |
|---|---|---|
| `npm run typecheck` | ✅ no errors | ✅ no errors |
| `npm test` (Vitest) | ✅ 54 passed / 0 failed (3 files) | ✅ 147 passed / 0 failed (12 files) |
| `npm run build` | ✅ (1 warning: chunk over 500 kB, pdf.js) | ✅ (same warning) |
| `npx playwright test` (desktop + mobile projects) | ✅ 20 passed, 1 skipped, 0 failed | ✅ 35 passed, 1 skipped, 0 failed |
| `npm audit` | 4 moderate | 4 moderate (unchanged) |

- The skipped test is `screens.spec.ts`, a screenshot generator that runs only when `SCREENSHOTS` is set (by design, unchanged).
- The new e2e file `learning.spec.ts` (14 tests) passed in three consecutive runs.
- **Coverage:** not measured. `@vitest/coverage-v8` is not installed, and no dependency was added for this.

### Existing tests

- No existing test was removed, skipped or weakened.
- One mechanical change: existing unit tests that construct `WaitSettings` objects gained `prepSeconds: 0`. This is required by the new type, and `0` reproduces the old formula exactly. Assertions are unchanged.
- All 20 original e2e tests pass unchanged.

### What the automated tests cover (v0.2 additions)

**Unit**:
- the engine (34 tests: extend, continue while paused, settings change while paused, stale-run guards, recorder release, repetition cap);
- review scheduling (date boundaries, DST, time zones, missed reviews, same-day re-rating, duplicates);
- sessions (pauses excluded, abandoned sessions dropped);
- guided plans (presets, reordering, repair of stored plans);
- research export (columns, RFC 4180, formula-injection guard, no text);
- audio clips (split, merge, normalise);
- storage (v1 → v2 IndexedDB migration preserves data; deletion cascades; backup v1/v2 import);
- voices (exact, accent and approximate matching; online labels);
- language handling (seven languages, quotes, dialogue dashes, list numbers, hyphenated compounds, page numbers, HTML/script text, 1 MB input).

**End-to-end** (`learning.spec.ts`, `layout-mobile.spec.ts`):
- +5 s and Continue while paused;
- no double playback on rapid mode switching (maximum speech queue depth of 1);
- a full eight-step guided routine, including recording with the microphone released afterwards;
- marking → Review → practise due → rating → rescheduling → removal;
- Progress separating measured and estimated values, and CSV/JSON export containing no text;
- reflection saved;
- backup → delete everything → restore (including review items);
- the microphone released on pause, and denied permission explained;
- other-accent and online-voice labels;
- script injection in an imported TXT not executed;
- import of a generated WAV file → manual split → practice of a clip with real `<audio>` playback;
- skip link, accessible names on all buttons, keyboard Space and `+`, "Your turn" announcement;
- Review and About screens offline;
- phone viewport: no horizontal scrolling on Practice, Guided, Review, About, Progress, Settings and Home.

### Mocked vs real

| Component | In automated tests |
|---|---|
| Speech synthesis | **Mocked** (deterministic fake engine with real start/end events). Real voices not tested. |
| Microphone | Chrome's **fake** capture device and real MediaRecorder |
| Imported audio playback | **Real** `<audio>` element in Chrome (generated WAV) |
| IndexedDB, service worker, offline | **Real** in Chrome |
| Clock | Fake in unit tests; real in e2e |

### Defects found and fixed during this work

| Defect | Found by | Fix |
|---|---|---|
| Continue shown while paused in a manual wait did nothing | Code audit + unit test | `continue()` ends the paused step and resumes |
| Changing settings while paused could skip segments (stale step index) | Unit test | Step index reset on settings update |
| Unbounded "speaking" time credited for an unattended manual turn | Code audit | Capped credit (`manualTurnCreditMs`) |
| Microphone stream held open for the whole session | Code audit | Recorder released on pause, stop and finish |
| Automatic service-worker update could reload the page mid-practice | Code audit | Update prompt instead of auto-reload |
| Abort listeners leaked in the real clock | Code audit | Listener removed after sleep |
| Countdown announced every second to screen readers | Code audit | Single live-region announcement per turn |
| 14-day chart shifted around daylight-saving changes | Unit test | Calendar-date arithmetic |
| Segmentation and clean-up issues (Spanish dialogue dashes, German closing quotes, list numbers, hyphenated compounds, meaningful numbers removed as page numbers) | New language tests | Rules corrected; tests added |
| Imported-audio playback hung ("Listen to the model" forever): the iOS unlock's deferred pause stopped the clip after it started | New e2e test | Unlock yields to playback; stalled playback resumes once, then reports an error |
| Review filters overflowed on phones (445 px in a 412 px viewport) | New mobile layout check | Filters wrap |
| Sepia theme muted text below WCAG AA (4.37:1 and 3.99:1) | Contrast calculation | Colour darkened (now 5.01–6.04:1) |

### Build and deployment checks

**`BASE_PATH=/imitatio/` build** (as in the GitHub Pages workflow), served under `/imitatio/` with `vite preview`:
- asset and manifest URLs are under `/imitatio/`;
- the service worker is registered at `/imitatio/sw.js` with scope `http://localhost:4174/imitatio/`;
- after going offline, About and Review loaded and reloaded from the cache.

The deployment workflow itself was **not** run: no push or deploy was made.

### Performance (measured; local, not representative of real networks)

| Measure | Baseline | Final | Method |
|---|---|---|---|
| Main JS chunk | 317.71 kB (100.77 kB gzip) | 388.98 kB (122.12 kB gzip) | `npm run build` output |
| CSS | 12.15 kB (3.59 kB gzip) | 16.60 kB (4.50 kB gzip) | same |
| Precache | 21 entries, 2541.52 KiB | 21 entries, 2615.48 KiB | same |
| First contentful paint, Home | not measured | 172–200 ms (5 cold loads, service worker blocked) | Playwright + Navigation/Paint Timing, `vite preview` on localhost, desktop Chrome |
| JS heap after Home load | not measured | about 3.9–4.0 MB | `performance.memory` (Chrome only) |
| Segmenting a ~1 MB text | not measured | 178 ms (test bound: < 5 s) | Vitest `language.test.ts` |

Not measured:
- load on real mobile networks or devices;
- memory during large PDF imports;
- long practice sessions (only covered by the manual checklist);
- storage use of imported audio beyond the 300 MB per-file limit check.

### Accessibility (automated only)

- All buttons on the practice screen have accessible names (e2e).
- A skip link is first in the tab order; keyboard control works (Space, `+`).
- The live region announces "Your turn. N seconds." once per turn and "Paused." on pause.
- Document language is set (`lang="en"`).
- **Contrast:**
  - 35 text/background pairs across the three themes were computed against WCAG 2.x;
  - all body and muted text now meets AA (4.5:1);
  - the red recording colour and the accent colour on surfaces were checked as UI colours (≥ 3:1).
- No screen-reader session (VoiceOver, TalkBack, NVDA) has been run. **Outstanding.**

### Privacy and security checks

| Check | Result |
|---|---|
| Network use in code | No `fetch`, XHR, beacon or analytics in the app source; the only network activity is loading the app's own files and, if the learner chooses an online voice, the browser vendor's speech service (outside Imitatio's control, labelled in the UI). The only external URLs in the source are the doi.org reference links on the About page, opened only if the learner clicks them |
| App works offline | e2e (root and `/imitatio/` paths) |
| Microphone only after a learner action, released on pause/stop | e2e (tracks counted via instrumented `getUserMedia`) |
| Recording indicator | Shown while recording (e2e) |
| Delete all data | e2e (library empty afterwards) |
| Backup and restore | e2e (documents and review items restored) |
| Exports user-initiated, without text | e2e (file contents checked) |
| HTML/script in imported text not executed | Unit (jsdom) and e2e (no dialog, no injected element) |
| CSV formula injection | Unit (`=`, `+`, `-`, `@` prefixed) |
| Dependencies | `npm audit`: 4 moderate findings in build-time dependencies only (`glob`, `minimatch` via `workbox-build` ← `vite-plugin-pwa`). They are not shipped to users. The suggested `npm audit fix --force` would downgrade `vite-plugin-pwa` to 1.1.0 (breaking), so it was **not** applied. |

---

## 2. Pedagogical and research validation

| Activity | Status |
|---|---|
| Expert review (checklist in VALIDATION_PLAN.md §2) | Not started |
| Usability pilot with SUS (§3) | Not started |
| Educational effectiveness study (§4) | Proposal only; not conducted, not approved |
| Literature verification | Metadata (Crossref/DataCite) for all references; abstracts for most. **No full texts read.** See SCIENTIFIC_FOUNDATIONS.md §1 and §8 |

## 3. Manual and device testing log

No manual device tests have been recorded yet. Use [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) and add rows here.

| Date | Device / OS | Browser | Sections tested | Result | Tester | Notes |
|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — |
