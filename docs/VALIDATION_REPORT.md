# Validation report

Only validation that has actually been carried out is reported here. What has not been done is listed as **outstanding**. The plan for the outstanding parts is in [VALIDATION_PLAN.md](VALIDATION_PLAN.md).

| Area | Status |
|---|---|
| Technical: automated tests in Chrome (engine level) | **Completed** for v0.2.0 release candidate 2 (§0) |
| Technical: other browser engines (Firefox, WebKit) | **Partly completed**: automated runs in Firefox 131 and WebKit 18.0 (Playwright 1.48) with every failure classified (§0.3). This is **not** testing in Safari or on an iPhone |
| Technical: upgrade from 0.1, blocked tab, rollback | **Completed in desktop Chrome** (§0.4). Not tested on a phone |
| Technical: physical devices (iPhone, iPad, Android, Windows, Mac Safari) | **Outstanding**: not executed. Workbook ready (`testing/imitatio-test-workbook.html`) |
| Real voices and real microphones | **Outstanding**: not executed |
| Accessibility | **Partly completed**: automated checks only; no screen-reader session |
| Expert pedagogical review | **Outstanding**: not started |
| Usability evaluation | **Outstanding**: not started |
| Educational effectiveness | **Outstanding**: no study conducted; **Imitatio's effectiveness is not validated** |

---

## 0. Pre-release validation, release candidate 2 (6 December 2026)

This section records the pre-release review. §1 below is the earlier v0.2.0 validation and is kept unchanged as a record.

**Evidence types used here:**
- **Automated, simulated:** fake speech engine; Chrome's or Firefox's fake microphone.
- **Automated, real browser function:** IndexedDB, service worker, offline cache, real `<audio>` playback.
- **Physical device:** none. Nothing in this section was tested on a phone, a tablet or with a real voice or microphone.

### 0.1 Environment

| Item | Value |
|---|---|
| OS | macOS 12.7.6 (x86_64) |
| Node / npm | 24.13.0 / 11.6.2 |
| Chrome runs | Playwright 1.65.2 with system Google Chrome 150.0.7871.125 |
| Firefox and WebKit runs | Playwright **1.48.2** in a separate temporary folder (`testing/cross-engine/run.sh`). Playwright 1.65 has no browser builds for macOS 12. Firefox 131.0; WebKit 18.0 (Playwright build 2009) |
| Coverage | `@vitest/coverage-v8` 5.1.2 (exact version, development only) |

### 0.2 Commands and results (final runs)

| Command | Result |
|---|---|
| `npm run typecheck` | ✅ no errors |
| `npm test` | ✅ 178 passed / 0 failed (14 files). See the note below on one unreproduced failure |
| `npm run build` | ✅ main chunk 390.14 kB (122.48 kB gzip); precache 21 entries (2616.99 KiB); same chunk-size warning as before (pdf.js) |
| `npx playwright test` (Chrome, desktop and mobile projects) | ✅ 37 passed, 1 skipped (screenshot generator), 0 failed |
| `npm run test:coverage` | 38.2% statements, 32.7% branches, 27.8% functions, 39.8% lines overall. By area: `core` 93.1%, `extract` 83.2%, `storage` 73.2%, `audio` 30%, `ui` 0% (the UI is covered by e2e, which this tool does not measure) |
| `npm audit` | 4 moderate, unchanged (build-time only; see §1) |

**Unreproduced unit failure.** In one run of `npm test`, made right after the build and the full e2e run, 1 of 178 tests failed. The output of that run was not kept, so the test is not known. It did not recur in 16 further runs, including 6 run three at a time in parallel. Treat it as a possible timing-sensitive test. If it appears again, record the test name and output in KNOWN_ISSUES.md.

New tests added in this review (each was confirmed to **fail on the previous code** before the fix):
- `tests/unit/recorder.test.ts`: microphone lifecycle, permission pending during close, concurrent opens, playback listeners.
- `tests/unit/engine.test.ts`: microphone opening race against pause.
- `tests/unit/storage.test.ts`: upgrade blocked by another tab.
- `tests/unit/demo-materials.test.ts`: segmentation of all ten demo files.
- `tests/e2e/learning.spec.ts`: skip link and focus; a recording that cannot be stored.

### 0.3 Cross-engine automated runs

Run with `testing/cross-engine/run.sh` and the same test files as Chrome. The `mobile.spec.ts` file runs only in the iPhone-sized project.

| Project | Passed | Failed | Skipped |
|---|---|---|---|
| Firefox 131, 1280 × 860 | 33 | 1 | 1 |
| WebKit 18.0, 1280 × 860 | 23 | 11 | 1 |
| WebKit 18.0, 1280 × 1600 | 25 | 9 | 1 |
| WebKit 18.0, iPhone 13 emulation | 2 | 1 | 0 |

**Classification of every failure**:

| Failure | Engines | Cause | Kind |
|---|---|---|---|
| Offline reload ("new screens open offline") | Firefox, WebKit, WebKit iPhone | Playwright's offline emulation makes the reload itself fail (`NS_ERROR_OFFLINE`; "WebKit encountered an internal error"). With the server actually stopped, reload, About, Library with a stored text, and Review all opened from the cache in Chrome, Firefox and WebKit | Automation limitation; offline works |
| Recording tests (guided routine, shadowing with recording, microphone released on pause, recording that cannot be stored) | WebKit | WebKit automation has no fake microphone: `getUserMedia` never resolves | Automation limitation. **Needs a physical device** (workbook R-01 to R-05) |
| Denied microphone permission | WebKit | **Test harness defect, now fixed.** WebKit can discard the `navigator.mediaDevices` object when no script holds it, losing the test's replacement `getUserMedia`. The helper now keeps a reference. Re-run alone afterwards: passed | Test fixed; no app defect |
| Skip link and keyboard tests | WebKit | By default Safari's Tab key moves only between form controls, not links (Option-Tab reaches links, or turn on "Press Tab to highlight each item") | Browser default; documented in KNOWN_ISSUES |
| Import of an audio file | WebKit | Playwright's WebKit contexts are ephemeral and refuse Blobs in IndexedDB, as in Safari private browsing. The app shows an error | Real browser behaviour, already handled. Normal Safari needs a device check (workbook A-01) |
| Imports missed the first click (860-px viewport only) | WebKit | Synthetic-input artifact: in the trace, mousedown and mouseup had the same `clientY` but different `pageY`. Gone with a 1600-px viewport | Automation artifact |

The WebKit runs above were made before the harness fix, so the table counts the denied-permission test as failed. No full WebKit run was repeated after the fix.

**What this does not show.** WebKit on macOS under Playwright is not Safari on an iPhone. It cannot show iOS audio-session behaviour, screen-lock interruptions, the installed home-screen app, real voices or the microphone indicator.

### 0.4 Upgrade, blocked tab and rollback (real Chrome, desktop)

Version 0.1 was built from commit 0261cf3 and served on the same origin as 0.2, with a profile containing a text, progress, a recording and statistics.

| Scenario | Result |
|---|---|
| 0.1 open, 0.2 deployed (prompt-type service worker) | 0.1 kept running until all its windows were closed; then 0.2 loaded |
| Data after the upgrade | Text, position, recording and statistics preserved (database v1 → v2) |
| A 0.1 tab still open while 0.2 opens | Before: 0.2 waited without explanation. **Fixed**: 0.2 now shows "Imitatio is open in another tab or window with an older version…", which disappears when that tab closes, and the library then opens |
| Rollback: 0.1 served again after the upgrade | 0.1 shows "Your library could not be opened: The requested version (1) is less than the existing version (2)". Data is not lost but is unusable in 0.1. **Rollback is not supported**; fixes must be shipped as newer versions (KNOWN_ISSUES) |

### 0.5 Defects found and fixed in this review

| Defect | Found by | Fix | Evidence |
|---|---|---|---|
| Pausing while the microphone permission prompt was open could leave the microphone on | Code review | Recorder generation check; stream released if closed meanwhile | Unit tests (fail before, pass after) |
| An old tab blocking the database upgrade left the app waiting silently | Real-Chrome upgrade test | Blocked notice; the open is retried when it fails | Unit + manual Chrome run |
| A recording that could not be stored (private browsing, full storage) was lost and the app said it was saved | WebKit run (Blob refusal) | Recording kept for the page; clear message | e2e (fails before, passes after) |
| Clicking anywhere moved keyboard focus to the main area in WebKit, and the skip link left focus on a non-focusable element | WebKit run | Skip link makes the main area focusable only for that jump | e2e |
| Abbreviations: "chap.", sentence-final "etc./a.m./p.m./ecc./usw.", German "str." before a number, German years after "als" | Demo-text segmentation tests | Rules added | Unit tests |
| Playback listener and object URL not always cleaned up | Code review | Single clean-up path | Unit test |

### 0.6 Demo materials

`demo/texts/` holds ten files, one per language option, with seven sections each. The unit test checks for every file:
- the language is detected;
- no segment at any level is empty;
- every sentence ends with punctuation;
- the specific sentences listed in `demo/README.md` are segmented as expected.

The texts have **not** been reviewed by native speakers, and they have **not** been read by real voices.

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
| Literature verification | Metadata for all references; abstracts for most. Five read in full text or an author version (6 December 2026); 13 still to obtain. See [REFERENCE_ACQUISITION.md](REFERENCE_ACQUISITION.md) and SCIENTIFIC_FOUNDATIONS.md §1 |

## 3. Manual and device testing log

No manual device tests have been recorded yet. Use the workbook (`testing/imitatio-test-workbook.html`; export its CSV) and add one summary row per device here.

| Date | Device / OS | Browser | Sections tested | Result | Tester | Notes |
|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — |
