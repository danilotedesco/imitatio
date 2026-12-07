# Decisions

Status keys: **Pending** (needs your approval), **Approved** (you decided), **Adopted** (routine decision taken under professional best practice; can be revisited).

Reply with the decision ID and letter, e.g. "D1 A, D2 A, D3 B".

---

## Decisions awaiting approval

Nine decisions are open. None has been assumed. Development so far followed the recommendations only where they did not publish, deploy, license or commit you to anything (D1, D2 and D5 recommendations are reversible; nothing was pushed or deployed).

**Most urgent:**
- **D7**, to start device testing;
- **D6** and **D8**, before any release;
- **D3**, before the code is made public.

### D1 — Application architecture (Pending; development follows the recommendation)
**Question:** What should Imitatio be built as?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Local-first installable web app (PWA)**, wrapped later as native apps (Capacitor for iOS/Android, Tauri for desktop) | One codebase; starts instantly; offline; private; free hosting | iOS stops system speech when the screen locks; no app-store presence until wrapped |
| B. Native cross-platform app now (Flutter or React Native) | Background audio and native speech everywhere | Several times the effort; store fees and reviews; slower iteration |
| C. Web front end with a server back end (as in v1) | Server-side voices and MP3 rendering | Hosting cost or cold starts; texts leave the device; no offline use |

- **Recommendation: A.**
- **Consequences:** A keeps the current code. B or C would mean a rewrite and a new privacy assessment.

### D2 — Natural voices strategy (Pending)
**Question:** How should Imitatio get natural-sounding voices beyond what each device provides?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Device voices now; optional offline neural voices (Piper) later; optional bring-your-own-key cloud voices after that** | Free, private, offline; consistent quality later; enables MP3 export | Each neural voice is a 20–75 MB download; no Latin neural voice |
| B. Also restore edge-tts through a small self-hosted helper | Excellent free voices in all languages | Unofficial service that can stop working; needs a server; sends text to Microsoft |
| C. Cloud voices first (Azure, Google or ElevenLabs key required) | Best quality immediately | Paid; online only; documents go to a third party |

- **Recommendation: A.**
- **Consequences:** A changes nothing now. B or C changes the privacy model and needs an updated privacy statement.

### D3 — Open-source licence (Pending; the code is "all rights reserved" until decided)
**Question:** Which licence should Imitatio use?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. GPL-3.0-or-later** | Allows bundling eSpeak-NG-based engines (Piper, eSpeak Latin); keeps derivatives open | Others cannot reuse the code in closed-source apps |
| B. MIT | Most permissive and simple | GPL voice engines must stay separately loaded modules |
| C. Keep private for now | Decide later | No outside contributions; a public repository without a licence is legally unclear to users |

- **Recommendation: A.**
- **Consequences:** this is needed before an experimental public release (RELEASE_READINESS R9). The chosen licence file and README section will be added; third-party licences are unchanged.

### D4 — Where the new code lives (Pending)
**Question:** Where should Imitatio v2 be published?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Branches of `danilotedesco/imitatio`** (`v2`, `research-informed`); `main` changes only when you approve | History and issues together | The repository carries v1's history |
| B. A new repository | Clean history | Two repositories to maintain. **The same GitHub Pages origin** (`danilotedesco.github.io`) would share browser storage with the current site |
| C. Local only | Nothing public | No off-site backup, no CI |

- **Recommendation: A.**
- **Consequences:** pushing a branch does not deploy. The workflow deploys only on pushes to `main`; pull requests are built and unit-tested but not deployed.

### D5 — Latin pronunciation (Pending)
**Question:** Which Latin pronunciation should Imitatio offer?

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Italian voice as an approximation (current) | Natural-sounding | Not classical pronunciation |
| B. eSpeak-NG Latin (classical rules) | Classical, offline | Robotic voice; GPL (see D3) |
| **C. Both, selectable per document** | Covers ecclesiastical and classical study | One more setting |

- **Recommendation: C.** A is implemented; B would come with the Phase 2 voice work.
- **Consequences:** none now.

### D6 — Pushing, merging and deploying 0.2.0 (Pending)
**Question:** What should happen to branch `research-informed`?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Push the branch now for review and backup; merge to `main` (which deploys) only after the P0 device tests pass and D8 is decided** | Off-machine backup; you can review the diff on GitHub; the public site stays at 0.1.0 | The branch is publicly visible (the repository is public) |
| B. Push, merge and deploy now | Learners get 0.2 at once | No physical-device testing yet. The 0.2 database upgrade is **one-way**: a later rollback to 0.1 would lock existing users out of their library (tested: "Your library could not be opened"). Fixes must be new versions |
| C. Keep local until the expert review and usability pilot | Most cautious | No off-site backup; longer delay |

- **Recommendation: A.**
- **Consequences:**
  - A: nothing changes for current users until the merge.
  - B: existing 0.1 users are upgraded on their next full app restart. Their data is preserved (tested in Chrome), but it cannot be opened by 0.1 again.
- I will not push, merge or deploy without your explicit instruction.

### D7 — How to reach the test build from your phones (New, Pending)
**Question:** Microphone access, installation and service workers need HTTPS. Where should the 0.2 test build run for physical-device testing?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. A separate preview site on a free static host with its own address** (for example a Netlify or Cloudflare Pages project connected to the `research-informed` branch, or a manual upload of `dist/`) | Real HTTPS; works on any phone; **separate origin, so preview data never mixes with the live site's data** on your devices; no change to the public site | Needs a free account with a third-party host; the address is public (unlisted) while it exists; the host sees access logs |
| B. Deploy 0.2 to the existing GitHub Pages site | No new account | This *is* the public release (see D6). It upgrades every visitor's data, and tests cannot be repeated against 0.1 |
| C. Local HTTPS on your Wi-Fi (a self-signed certificate made with mkcert, `vite preview --https`) | Nothing leaves your network; no account | You must install and trust a certificate on each phone; more setup; works only at home |

- **Recommendation: A**, with the preview removed after testing. If you prefer no third party, choose C and I will write step-by-step instructions.
- **Consequences:**
  - A: a public test address exists until removed.
  - B: equivalent to D6-B.
  - C: about 30 minutes of setup per device.

### D8 — Form of the first public release of 0.2 (New, Pending)
**Question:** When the device tests pass, how should 0.2 be published?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. "Experimental" release**: a visible label in the app and README ("Experimental: research-informed, effectiveness not yet studied"), a release note asking existing users to export a backup, and known limitations linked | Honest; lets learners use it while evaluation continues; matches RELEASE_READINESS §2 | Some users may be put off by the label |
| B. Wait for the expert review and usability pilot before any public release | Stronger evidence of usability | Months of delay; current users stay on 0.1 |
| C. Ordinary release without an experimental label | Simpler | Risks implying more evidence than exists |

- **Recommendation: A.**
- **Consequences:** A needs a small text change (label and release note), which I can prepare for your approval. It adds no claim of effectiveness.

### D9 — Usability pilot, expert review and ethics (New, Pending)
**Question:** How should the human evaluations be run?

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. First a small informal usability check (3–5 people you know) and 1–2 expert reviews as product feedback, with no publication of data; later a formal study under ethics approval** | Fast, low burden; improves the app before a study | Results cannot be published as research |
| B. Run the usability pilot as research from the start, with institutional review board (IRB) review at your university | Publishable; ethically documented | Slower (review weeks); consent forms and data management plan needed |
| C. Postpone all human evaluation | No effort now | Release decisions without user evidence |

- **Recommendation: A.** Ask your IRB office whether informal product feedback needs review (rules differ by institution; I cannot determine this for you).
- **Consequences:** A requires a short information sheet and consent wording (VALIDATION_PLAN §3 has the protocol). B adds an IRB application. Activity exports remain user-initiated in all options.

---

## Adopted decisions (routine)

| ID | Decision | Reason |
|---|---|---|
| A1 | React 19 + TypeScript + Vite | Continuity with v1 (React), large ecosystem, typed code for long-term maintenance |
| A2 | IndexedDB via `idb` for documents, progress, recordings; localStorage for settings | Large quota, works offline, supports Blobs |
| A3 | Hash-based routing | Works on any static host, sub-folders (GitHub Pages) and offline |
| A4 | pdf.js **legacy** build | Modern build uses `Promise.try`, missing on iOS < 18.2 and Node 22 |
| A5 | Sentence segmentation by rules with per-language abbreviation lists (en, fr, it, es, pt, de, la) instead of `Intl.Segmenter` | `Intl.Segmenter` splits after "Dr." and "Sr." in several languages; rules are testable and identical on every browser |
| A6 | Pause during playback restarts that playback; pause during a countdown keeps the remaining time | `speechSynthesis.pause()` is unreliable on Chrome/Android |
| A7 | Keep only the latest recording per segment | Bounded storage; simple compare UI |
| A8 | Statistics count time and repetitions only; no pronunciation scores | Spec forbids unvalidated scores |
| A9 | Original app moved to `legacy/` on branch `v2`, tagged `v1-original`; committed virtual environments, logs and build output removed from the v2 tree | Preserve v1 while keeping v2 lean (v1 files remain in history and the tag) |
| A10 | Text conventions: `# ` = chapter, `target || prompt` = pair | Editable by hand, no hidden structure |
| A11 | Language guess from stop-words only pre-selects the picker | The user always confirms the language |
| A12 | CSV import keeps v1's prompt/response format; the user chooses which column to practise | Preserve useful v1 functionality |
| A13 | Text over ≈ 220 characters is spoken in chunks | Chrome stops long utterances after ~15 s |
| A14 | A small set of sample texts written for Imitatio (plus Caesar, public domain) | Lets a new user try the flow; saved as ordinary editable documents titled "Sample" |
| A15 | Repeat pause = `clamp(audio × multiplier + preparation, min, max)`, defaults 1.5 / 0.5 s / 1.5 s / 20 s | No research establishes an optimal repetition pause; the formula is a transparent design choice the learner can change, extend (+5 s) or replace with manual mode (docs/PEDAGOGICAL_DESIGN.md §4) |
| A16 | Spaced review on calendar dates with intervals 1/3/7/14/30 days and three learner labels | Spacing is supported for L2 learning (Kim & Webb 2022), but no schedule is validated for pronunciation; a simple, explainable ladder; equal vs expanding schedules performed similarly, so no superiority is claimed |
| A17 | Guided routine presets (Beginner/Intermediate/Advanced/Custom) are labelled as starting points, not CEFR levels | Avoids implying a level assessment |
| A18 | No pronunciation scores, streaks, points or badges; labels and reflections are the learner's own judgements | Unvalidated scores could mislead; gamification is not a project goal |
| A19 | Progress separates measured values, estimates and self-reports | Speaking-opportunity time is not proof of speaking |
| A20 | Microphone released whenever practice pauses or stops | Privacy; the OS indicator should reflect real use |
| A21 | Service worker update by prompt instead of automatic reload | An automatic reload could interrupt practice |
| A22 | Same-language voices with another regional accent are offered and labelled; another language is never substituted silently | Better than "no voice" while staying honest |
| A23 | Human audio import with manual segmentation only; imported audio and recordings are not in backups | No automatic transcription/alignment (Phase 3, unvalidated); keeps backups small; documented in KNOWN_ISSUES |
| A24 | Optional reflection (1–5 self-report) is off by default and never used for scheduling | Respect for the learner's time; self-report is not a validated measure |
| A25 | Activity export is user-initiated and contains no text, audio, titles or voice names | Research-friendly without telemetry (docs/DATA_DICTIONARY.md) |
| A26 | `npm audit fix --force` not applied | It would downgrade vite-plugin-pwa to 1.1.0 (breaking); the 4 moderate findings are in build-time dependencies only |
| A27 | ~~Test coverage tooling not added~~ (superseded by A34) | — |
| A28 | Pronunciation analysis, alignment, pitch/rhythm visualisation and automatic feedback (Priority 3) not implemented | Require validated methods; documented in ROADMAP Phase 3 |
| A29 | `MicRecorder` cancels a microphone request that is still pending when practice pauses or stops; a stream that arrives later is stopped at once | Found in the pre-release review: a pause during microphone start-up could leave the microphone open |
| A30 | When an older Imitatio tab blocks the database upgrade, the app shows a message instead of waiting silently | Found in the pre-release review; tested with fake-indexeddb and in real Chrome |
| A31 | `<main>` is focusable only while the skip link sends focus to it | With a permanent `tabIndex=-1`, WebKit moved focus to `<main>` on every mouse click on a button (found in the WebKit run). A missed first click seen in the same run was traced to inconsistent synthetic mouse coordinates in Playwright's WebKit on macOS 12, not to the app (VALIDATION_REPORT §0.3) |
| A32 | Recordings that the browser refuses to store are kept for the current page and the learner is told | Safari private browsing cannot store audio in IndexedDB (found by the WebKit run); previously the failure was silent |
| A33 | Segmentation rules: "chap." is an abbreviation; after "a.m.", "p.m.", "etc.", "ecc.", "usw." a capital starts a new sentence; German street abbreviations ("…str. 12"); four-digit years are not German ordinals | Errors found with the multilingual demo texts |
| A34 | Unit coverage measured with `@vitest/coverage-v8@5.1.2` (exact version, dev dependency); supersedes A27 | Requested in the pre-release brief; MIT licence; `npm audit` unchanged |
| A35 | Cross-engine e2e runs use Playwright 1.48 in a separate folder on macOS 12; the project stays on 1.65 | Playwright 1.65 has no browser builds for macOS 12; 1.48 is the last with WebKit and Firefox builds for it |

## Human approvals log

| Date | Item | Decision |
|---|---|---|
| — | — | (none yet) |
