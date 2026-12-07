# Technical assessment (pre-release review)

Imitatio 0.2.0, branch `research-informed`, 6 December 2026. An independent critical review of the code before release, done by reading the source and by targeted tests. Results of the test runs are in [VALIDATION_REPORT.md](VALIDATION_REPORT.md). The release gates are in [RELEASE_READINESS.md](RELEASE_READINESS.md).

## Kinds of evidence

Every finding below says which kind of evidence supports it. They are not interchangeable.

| Code | Kind of evidence | What it can show | What it cannot show |
|---|---|---|---|
| **R** | Code review | Logic errors, missing clean-up, unhandled cases | That the code works in a browser |
| **U** | Unit test with mocks (fake clock, fake speaker, fake recorder, stubbed `getUserMedia`, in-memory IndexedDB) | State-machine and timing logic, deterministic races | Browser and device behaviour |
| **S** | Automated browser test with **simulated** speech and Chrome's **fake** microphone | The real app in a real engine: storage, service worker, layout, real `<audio>` playback, real MediaRecorder | Real voices, real microphones, OS indicators, autoplay rules on phones |
| **E** | The same automated tests in **other engines** (WebKit, Firefox, Playwright builds for macOS) | Engine-specific defects | Safari on iPhone/iPad, Firefox on Android, installed apps |
| **P** | **Physical device** test by a person | Everything above, in reality | — |

**No P evidence exists yet.** Fake microphone and simulated voice tests are not physical-device validation.

## Summary of this review

| Area | Verdict | Fixed in this review | Remaining risk | Evidence |
|---|---|---|---|---|
| Audio playback and timing | Sound design; one risk depends on devices | — | Engines that fire speech events late or never | R, U, S, E |
| Race conditions | **One defect found and fixed** | Pause while the microphone is opening | Low | R, U |
| Memory leaks | Minor leak fixed | Abort listener in recording playback | Long sessions not measured | R, U |
| Microphone permissions and lifecycle | Good after the fix | See race conditions | OS indicator behaviour unverified on devices | U, S |
| Browser compatibility | **One WebKit defect fixed** (silent recording-save failure); one focus side effect removed; automation artifacts identified | Recording-save failure; `<main>` focus on click | Safari on iOS untested | E |
| Offline functionality | Works in Chrome (root and `/imitatio/`) | — | WebKit offline reload not automatable here | S |
| Online vs offline voices | Labelled; errors explained | — | Vendor behaviour varies; the `localService` flag cannot be verified | R, S |
| Service-worker update | Prompt-based; measured upgrade path from 0.1 | — | Long-open installed apps check for updates only on start | S |
| Data-loss risks | Mitigated, not eliminated | Upgrade blocked by an old tab now explained | Eviction; recordings and audio not in backups | R, U, S |
| Migration and rollback | Upgrade preserves data; rollback impossible | — | Rollback locks users out (by design of IndexedDB versions) | U, S |
| Backup and restore | Correct for documents, progress, review, sessions | — | Recordings and imported audio excluded | U, S |
| Accessibility | Automated checks pass | `<main>` no longer takes focus on clicks | No screen-reader session yet | S, E |
| Security and privacy | No network use; no HTML injection; CSV guarded | — | No Content Security Policy | R, U, S |
| Dependencies | Unchanged 4 moderate build-time findings | Coverage tool added (no new findings) | Build-tool advisories | R |

## Findings

### 1. Audio playback and timing

- **Countdown accuracy (R, U, S).** A turn is one `setTimeout` that re-reads its deadline after +5 s, pause or Continue, so errors do not accumulate. Accuracy is limited by timer resolution and by when the speech engine reports the end of speech. Unit tests check the arithmetic with a fake clock. The e2e tests check the visible countdown in Chrome, WebKit and Firefox (with simulated speech).
- **Adaptive waiting depends on speech events (R).** The turn length uses the measured time from the engine's `start` to `end` events. If an engine fires `start` late, the measured audio is shorter and so is the turn. If `start` never fires, the time is measured from the request, which is slightly longer. If `end` never fires, a safety timer ends the wait after 15 s plus three times the estimated length. The turn then starts late but practice continues. **Device check needed:** workbook C-02 and C-03.
- **First playback on iOS (R).** If the voice list is not yet loaded, speech starts after waiting for it, which may fall outside the tap that iOS requires. The app then reports "Speech did not start" after up to about 8 s, instead of hanging. **Device check needed:** C-01.
- **Long sentences (R, U).** Text over 220 characters is spoken in chunks, because Chrome stops long utterances after about 15 s. Chunks can add short pauses (V-09).
- **Imported audio (S, E).** Playback of the chosen interval, with stall detection: one automatic resume, then an error after 4 s without progress. It passed in Chrome. In WebKit automation audio could not be stored (see §5), so playback there is untested.
- **Background (R, S).** Repeat and Shadow pause when the app goes to the background (setting on by default), because timers are throttled. Listen mode continues if the browser allows. iOS stops system speech when the screen locks (known).

### 2. Race conditions

- **Fixed: pause while the microphone is opening (R, U).** When recording was on, each learner turn first asked for the microphone. If the learner paused, left the screen or the run was replaced while that request was still pending, the request completed afterwards. The microphone then stayed open and recording until the next pause, with the OS indicator on.
  - Now `MicRecorder.close()` cancels pending requests: a stream that arrives late is stopped at once.
  - The engine also cancels and releases if the run changed while the recorder was starting.
  - Regression tests: `tests/unit/recorder.test.ts` (real `MicRecorder`, stubbed `getUserMedia`) and `engine.test.ts`, "microphone opening race". These fail on the previous code.
- **Verified (U, S):**
  - stale-run guards (no double playback after rapid mode switching, repeat, next and previous);
  - Continue while paused;
  - settings changed while paused;
  - compare playback is cancelled when practice starts;
  - the per-segment tools are hidden while practice runs.

### 3. Memory and resource leaks

- **Fixed (R, U):** `playBlob` (Model / Mine / Both) left its abort listener attached after playback ended. It now removes it and revokes the object URL exactly once.
- **Checked (R):** these are all released:
  - object URLs for exports, the audio editor and imported audio;
  - utterance references, kept only while speaking;
  - intervals, wake lock and media-session handlers;
  - the engine's abort listeners, on screen exit.
- **Not measured:** memory over a 30-minute session on a phone (workbook L-01).

### 4. Microphone permissions and recording lifecycle

- The microphone is requested only when the learner turns recording on or presses Record. Turning recording on asks for permission and immediately releases the microphone; it opens again only during practice. It is released on pause, stop, finish, leaving the screen, and now also on a pause during start-up.
- Evidence: U, plus S in Chrome, where the fake device's tracks are counted with an instrumented `getUserMedia`.
- WebKit automation has no fake microphone (`getUserMedia` stays pending), so these tests cannot run there (§5).
- **Device check needed:** the OS microphone indicator (R-03).

### 5. Browser compatibility

**Cross-engine automated runs (E):**
- Playwright 1.48 with WebKit 18.0 (desktop and the iPhone 13 profile) and Firefox 131;
- Playwright 1.65 with Chrome 150.

Results are in VALIDATION_REPORT §0.3. Findings:
- **Changed: `<main>` is no longer permanently focusable.**
  - With `tabIndex=-1` on `<main>` (for the skip link), WebKit moved focus to `<main>` on every mouse click on a button, because WebKit does not focus buttons on click. That also changed where keyboard Tab continued.
  - Now `<main>` is focusable only while the skip link sends focus there. Regression test: e2e "skip link moves focus…".
- **Not an app defect: missed first click in WebKit automation.**
  - In the WebKit run, the first click on "Save and practise" after a file import, on a scrolled page, did nothing.
  - Tracing the events showed mouse-down and mouse-up with the same viewport coordinates and the same scroll position, but different page coordinates and different target elements. A real browser cannot produce that, so the cause is Playwright's synthetic input in WebKit on macOS 12.
  - With a viewport tall enough to avoid scrolling, the same click works.
  - The physical check is workbook T-01, which imports a file and saves it on a real device.
- **Fixed: recordings that cannot be stored are no longer lost silently.**
  - WebKit's ephemeral sessions, as in Safari Private Browsing, refuse to store audio Blobs in IndexedDB ("BlobURLs are not yet supported").
  - Imported audio already showed this error. Recordings made during practice failed silently.
  - Now the take stays playable on the page and a message explains it was not saved. Regression test: e2e "a recording that cannot be stored…".
  - Remaining limitation: in Safari Private Browsing, imported audio and recordings cannot be saved at all (KNOWN_ISSUES).
- **Platform behaviour, not a defect:** Safari and WebKit do not move focus to links with Tab unless "Press Tab to highlight each item" is enabled. The skip link is therefore reached with Option+Tab in Safari (workbook Y-02).
- **Test-harness defect, fixed:** the denied-permission test failed in WebKit because WebKit can discard the `navigator.mediaDevices` object when no script holds it, which removed the test's replacement `getUserMedia`. The test helper now keeps a reference; the test then passed in WebKit. No app change was needed.
- **Automation limits:** no fake microphone in WebKit, so the recording tests cannot run there; Firefox and WebKit could not reload a page under Playwright's offline emulation (`NS_ERROR_OFFLINE`, "internal error"). These tests are reported as not executable, not as passes.

### 6. Offline functionality

- **Chrome (S):** after the first visit, every screen and practice with a local voice works offline. This was checked at the root and under `/imitatio/` with the service worker's scope. The service worker precaches 21 files (about 2.6 MB).
- **Firefox 131 and WebKit 18.0 (S):** with the preview server actually stopped (instead of emulated offline), reload, About, the Library with a stored text, and Review opened from the cache in both engines, and in Chrome.
- **Not verified:** offline on a physical phone, and in the installed home-screen app. **Device check needed:** I-03.

### 7. Online versus offline voices

- Voices that the browser reports as remote (`localService === false`) are labelled "online". Their errors map to "This voice needs an internet connection…".
- Imitatio cannot verify the flag; vendors decide what their engines do. Some engines may fail silently offline; the start watchdog then reports "Speech did not start". **Device check needed:** V-05.

### 8. Service-worker update behaviour

- 0.2 uses an update prompt: a banner with Reload and Later. Practice is never reloaded automatically.
- **Measured (S, Chrome):** an installed 0.1 (auto-update) keeps running 0.1 after 0.2 is deployed, also after a reload, until all its windows are closed. The next start runs 0.2 and upgrades the data.
- **Remaining risk:** an app left open for days checks for updates only when started. This is acceptable for a learning app.

### 9. Data-loss risks

| Risk | Mitigation | Residual |
|---|---|---|
| Browser clears site data (storage pressure; Safari clears data of sites not used for a while unless installed) | Persistent-storage request; install prompt in README; backup | Real on Safari if not installed; users must back up |
| Recordings and imported audio lost when site data is cleared | **Complete backup** (.zip) includes them; Settings states what each backup contains | Users must make the backup |
| Restore fails part-way | **New:** one transaction, explicitly aborted on any error (a real defect: partial writes were committed before) | None found (U) |
| Private browsing | Text works; audio cannot be stored (now explained) | Everything is lost when the private window closes (browser behaviour) |
| Delete all data | Two-step confirmation | No undo (by design) |
| Database upgrade blocked by an old 0.1 tab | **New:** message "Imitatio is open in another tab…"; the upgrade completes when the tab closes (tested: U, S) | None found |
| Storage full | Save errors are shown for documents, audio and now recordings | — |

### 10. Database migration and rollback

- **Upgrade 0.1 → 0.2 (U, S):** new stores are added; nothing is changed or deleted. Tested with fake-indexeddb (a realistic library: 60 texts, 240 recordings, a year of statistics), and in real Chrome with a real 0.1 build at the same address.
- **Atomicity (U):** the upgrade runs in IndexedDB's version-change transaction. A failure during the upgrade (simulated) aborts it: the database stays at version 1 with all data, and a retry succeeds.
- **Pre-migration snapshot (U, S):** before opening the database at version 2, the app detects a version-1 library with `indexedDB.databases()` (without opening it) and shows a one-time screen offering a backup, read from the library at its own version without upgrading it. Tested that this creates no stores and changes nothing.
- **Rollback (S):** after the upgrade, a 0.1 build cannot open the database. testing/upgrade/run.sh demonstrates the way back in real Chrome: 0.1 library → backup from the 0.2 screen → upgrade → 0.1 refuses → delete the database → restore the backup in 0.1 → data present. **The database itself is not rolled back, and no automatic rollback is promised.**
- **Policy:** do not redeploy 0.1 once 0.2 is live; fix forward with 0.2.x (DECISIONS D6).
- **Storage failures (U):** quota errors on restore are reported before writing (free-space estimate) and during writing (transaction aborted); private-browsing failures are explained.

### 11. Backup and restoration

| Aspect | Backup without audio (.json, format 3) | Complete backup (.zip, format 1) |
|---|---|---|
| Contents | Texts, positions, statistics, marks, sessions, settings | The same (`data.json`) plus every recording and imported audio file, and `manifest.json` |
| Memory | Small | Audio is streamed into the ZIP without compression and folded into the output every 8 MB; peak memory is roughly the size of the largest audio file plus the output. Not measured on phones |
| Integrity | JSON validation | SHA-256 for `data.json` and each audio file, checked before anything is written; damaged audio files are skipped and counted |
| Duplicates | Merge by id; statistics take the larger value | Same; audio replaces the item with the same id |
| Corruption, truncation, other files | Rejected with a message; nothing changed | Same (U: damaged checksum, truncated, foreign ZIP, manifest missing, newer format) |
| Interrupted restore | All-or-nothing (one transaction) | All-or-nothing; if audio cannot be stored, the app offers to restore without audio |
| Storage | — | Free space checked before writing (`NotEnoughSpaceError`) |
| Backward compatibility | Formats 1–3 restore in 0.2; 0.1 restores the parts it knows | Needs 0.2 or later |
| Cross-device | Plain JSON | Audio formats differ (Safari MP4/AAC, Chrome/Firefox WebM/Opus); a recording may not play in another browser (KNOWN_ISSUES) |
| Privacy | Full texts in plain text | **Contains the learner's voice**; stated next to the button; no encryption |

Evidence: U (tests/unit/backup.test.ts, 15 tests), S (e2e in Chrome, Firefox and WebKit: complete backup round-trip with imported audio). Not measured: very large libraries on phones (workbook D-07, D-08).

### 12. Accessibility

- **Automated (S, E):**
  - all buttons have accessible names;
  - the skip link and keyboard shortcuts work;
  - a single live-region announcement per turn;
  - `lang` is set;
  - 35 colour pairs meet WCAG AA;
  - no horizontal scrolling on a phone viewport.
- **Changed:** `<main>` no longer takes focus on mouse clicks (§5).
- **Not done:** screen-reader sessions with VoiceOver, TalkBack, NVDA or Narrator (workbook Y-01).

### 13. Security and privacy

- **No network use** by the app beyond loading its own files (R). There are no fetch, XHR, beacons or analytics in the source. The only external URLs are the doi.org reference links.
- **Imported HTML and scripts are not executed (U, S, E):** React escapes text, and imported HTML is converted to text.
- **CSV export:** formula-injection guard and RFC 4180 quoting (U).
- **Exports and backups happen only on a learner action (S).**
- **Online voices** send the spoken text to the browser or OS vendor; this is disclosed in the UI and README.
- **Recommendation (not implemented): a Content Security Policy.**
  - GitHub Pages cannot set headers, but a `<meta http-equiv="Content-Security-Policy">` can limit scripts to the app's own files. That reduces the impact of any future injection bug.
  - It needs a hash for the inline theme script and a check that pdf.js and the service worker still work.
  - Suggested for 0.2.x after the device tests, so that a policy error cannot block the release.

### 14. Dependencies

- `npm audit` shows 4 moderate advisories (`glob`, `minimatch` via `workbox-build` ← `vite-plugin-pwa`). They are used at build time only and are not shipped to users. The forced fix would downgrade `vite-plugin-pwa` to 1.1.0 (breaking), so it was not applied.
- `@vitest/coverage-v8@5.1.2` was added as an exact-version dev dependency (MIT licence). The audit is unchanged.
- **Tooling limit:** Playwright 1.65 has no browser builds for macOS 12. Cross-engine runs therefore used Playwright 1.48 in a separate folder; the project's dependency was not changed.

### 15. Unit coverage: risk-based targets

The percentages are a by-product, not the goal. Targets are set by risk of data loss or wrong behaviour that the end-to-end tests cannot see.

| Area | Statements now | Target | Why |
|---|---|---|---|
| `src/storage` (library, backup, migration) | 83% | ≥ 80%, and every failure path of restore and migration tested | Data loss is the worst failure; failure paths are hard to reach in e2e |
| `src/core` (segmentation, timing, scheduling) | 93% | ≥ 90% | Pure logic; errors silently change practice |
| `src/extract` (file import) | 83% | ≥ 75% | Many formats; e2e covers one per format |
| `src/audio` (speech and recorder wrappers) | 30% | No numeric target | Behaviour depends on real engines; covered by e2e with simulated speech and by device tests. Unit-testing the wrappers against mocks would mostly test the mocks |
| `src/ui` | 0% (unit) | No unit target | Covered by the Chrome, Firefox and WebKit e2e suites, which coverage does not count |

Overall: 41% statements, 35% branches. Raising this number by testing screens with mocks was rejected as superficial.
