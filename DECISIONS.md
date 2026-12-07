# Decisions

Status keys: **Pending** (needs your approval), **Approved** (you decided), **Adopted** (routine decision taken under professional best practice; can be revisited).

Reply with the decision ID and letter, e.g. "D3 A, D7 A".

---

## Provisional directions (your decisions of 6 and 7 December 2026)

| ID | Decision | Status |
|---|---|---|
| D1 | **A**: continue as an installable Progressive Web App; native wrappers later if needed | Approved as the current development direction |
| D2 | **A**: device-provided voices; optional offline neural voices considered later | Approved as the current development direction. Nothing about neural voices is implemented |
| D4 | **A**: keep developing in `danilotedesco/imitatio`, on branches | Approved as the current development direction |
| D3 | **MIT** for code and documentation, "Copyright (c) 2026 Danilo Tedesco". Personal project. All shipped dependencies are permissive; their notices are in THIRD_PARTY_NOTICES.md | Approved and applied (7 Dec): LICENSE, `package.json` |
| D5 | **A**: keep Latin with the revised wording ("Italian voice, Ecclesiastical-style"; not Classical) and its stated limitations. Never present the Italian voice as an authentic Latin model | Approved (7 Dec). Classical Latin only through imported human recordings for now |
| D6 | Local commits approved (6 Dec). Preparing `research-informed` for remote review approved (7 Dec), **after** pre-push checks. **No merge into `main`, no production deployment** | Pre-push checks reported 7 Dec: the repository is **public**, so pushing publishes the unlicensed 0.2 source. Push waits for your confirmation |
| D7 | **Tailscale Serve** for the private preview (separate origin, authenticated devices only). **Never Tailscale Funnel** | Approved (7 Dec); setup in progress with you (docs/PREVIEW.md §4) |
| D8 | Experimental designation and upgrade notice approved (docs/RELEASE_NOTES_DRAFT.md). Must state: experimental status; device-dependent voice quality; no validated pronunciation assessment; no demonstrated educational effectiveness; backup before upgrading | Approved (7 Dec). **Production deployment needs your final approval after device testing** |
| D9 | External usability studies and expert reviews **deferred**. You use the app yourself first. Materials kept (docs/USABILITY_KIT.md). No recruitment, no formal research | Deferred (7 Dec) |
| — | **Development freeze**: only fixes for defects, data-loss risks, accessibility problems or significant usability problems found in testing | In force from 7 Dec |

The options and reasons for D1, D2 and D4 are kept in the history of this file (commit 162a97d).

---

## Decisions awaiting approval

The sections below keep the options and reasons. Current status is in the table above. Originally most urgent:
- **D7 (preview hosting)**, to start device testing;
- **D3 (licence)**, before the repository's code is presented as reusable;
- **D8 (release form)** and the remote part of **D6**, before any release.

### D3 — Licence: MIT or GPL-3.0-or-later (MIT preferred, conditional; not applied — see table)

**Facts checked on 6 December 2026:**
- **Licensing before 7 Dec:** no LICENSE file; `package.json` says `UNLICENSED`; README says "all rights reserved". Version 1 (`legacy/`) has no licence either.
- **Libraries shipped in the app** (31 packages, read from `node_modules`): MIT, ISC, BSD-2-Clause, BSD, Apache-2.0 (pdf.js), MIT AND Zlib (pako), PSF-2.0 (argparse, a dependency of mammoth). JSZip is dual-licensed (MIT or GPL-3.0-or-later).
  - Every one of these is compatible with **both** MIT and GPL-3.0. Apache-2.0 is compatible with GPL-3.0, though not with GPL-2.0-only.
  - Each library keeps its own licence and notice whichever you choose.
- **Future voice engines (D2):**
  - Piper's code is MIT, but its phonemizer uses eSpeak NG, which is GPL-3.0.
  - A build that **bundles** eSpeak NG must be distributed under GPL-3.0 terms **as a whole**. Imitatio's own code can be MIT and still be combined into such a build, because MIT allows it.
  - So MIT does not block neural voices. It means a bundled build carries GPL obligations for that distribution.
  - The earlier recommendation of GPL assumed MIT would block this. That assumption was wrong, and the recommendation is revised below.

| Consideration | MIT | GPL-3.0-or-later |
|---|---|---|
| Academic reuse (other researchers adapt Imitatio for a study) | Simple: keep the notice | Allowed; their distributed modifications must also be GPL with source |
| Reuse inside institutional or commercial tools (an LMS, a language school's app) | Allowed, including closed-source | Allowed only if the combined product is released under GPL; most companies avoid this |
| Your own later commercial use | Unrestricted | Unrestricted for you as the copyright holder, **unless** you accept outside contributions without a contributor agreement (then you are bound by GPL for their code) |
| Outside contributions | Inbound = outbound MIT; no agreement needed | Inbound = outbound GPL; relicensing later needs every contributor's consent |
| Compatibility with bundling eSpeak NG / Piper later | Yes (the bundle is distributed under GPL) | Yes |
| Protection against closed forks | None | Strong: distributed derivatives must stay open |
| Familiarity for reviewers, funders, university tech-transfer offices | Very common, minimal review | Common; some offices review copyleft more carefully |

**Options:**
- **A. MIT.**
- **B. GPL-3.0-or-later.**
- **C. Keep all rights reserved for now.** A public repository without a licence lets people read the code but not legally reuse it.

**Recommendation: A (MIT)**, if your priority is the widest academic and educational reuse with the least friction.
- Choose B if you specifically want to prevent closed-source derivatives.
- **Ownership:** confirmed by the author as a personal project (7 Dec).
- **Separately:** documentation and demo texts could use CC BY 4.0. The Latin passages are public domain either way.

**Consequences:**
- With A or B I will add a LICENSE file, set `package.json`, and update the README and the About page credit.
- Third-party notices are unchanged.
- **Applied (7 Dec):** MIT, LICENSE and THIRD_PARTY_NOTICES.md added.

### D5 — Latin pronunciation (Approved: option A)

**Reassessment:**
- **Classical (restored) pronunciation:** what most university and school Latin courses teach.
  - c and g are always hard; v = /w/; ae = /ai/; distinctive vowel length; stress set by syllable weight.
- **Ecclesiastical (Italianate) pronunciation:** used in church Latin and choral singing.
  - c and g are soft before e and i; ae and oe = /e/; v = /v/; vowel length usually not distinguished.
- **What Imitatio does today:** an **Italian** voice reading Latin spelling.
  - It produces something close to Ecclesiastical pronunciation, because Italian spelling rules resemble it.
  - It may still mis-stress Latin words, ignores vowel length, and has Italian vowel quality.
  - **It is not authentic Latin pronunciation of either kind.**

**Changed now (reversible wording, no new feature):**
- The language option is now labelled "Latin (Italian voice, Ecclesiastical-style)".
- Its note says this only approximates Ecclesiastical pronunciation, is not Classical pronunciation, and may get vowel length and stress wrong.
- The note recommends a teacher's recording, imported as audio, for Classical pronunciation.
- The About page, demo README and workbook test V-07 say the same.

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Keep the Italian-voice approximation, clearly labelled as above; recommend imported human recordings for Classical pronunciation** | No new code; honest; imported audio already works for any pronunciation | No synthetic Classical model |
| B. Add eSpeak NG's Latin voice as a "Classical (robotic)" option | Rule-based Classical consonants and vowels, offline | Robotic; the bundle becomes GPL (see D3); its rules would need checking by a Latinist |
| C. Remove synthetic Latin and offer Latin only through imported recordings | Never presents an approximation as a model | Loses quick practice for learners without recordings |

- **Recommendation: A for this release**, revisiting B with the voice work under D2, and only after a Latin teacher has checked it.
- **Consequences:** none beyond the wording already changed.

### D6 — Remote operations for 0.2.0 (Partly approved — see table)
Options unchanged from the previous version of this file:
- **A.** Push the branch for review and backup, and merge to `main` (which deploys) only after the P0 device tests pass and D8 is decided.
- **B.** Push, merge and deploy now.
- **C.** Keep local.

**Recommendation: A.** I will not push, merge or deploy without your explicit instruction.

### D7 — Isolated preview environment (Approved: Tailscale Serve)

**Prepared:**
- `npm run build:preview` builds a test version with its own name ("Imitatio Preview (test build)"), manifest id, theme colour and a visible banner.
- **Isolation by origin was verified in Chrome** (`testing/preview/isolation-check.mjs`): IndexedDB, localStorage, service workers, Cache Storage and app identity are all separate on a different origin. The same check shows that a sub-path of the same origin is **not** isolated.
- Details and setup steps are in [docs/PREVIEW.md](docs/PREVIEW.md).

| Option | Who can open it | Separate origin | Needs | Notes |
|---|---|---|---|---|
| **A. Tailscale Serve from your Mac** (`https://<your-mac>.<tailnet>.ts.net`) | **Private and authenticated**: only devices signed in to your Tailscale account | Yes | Free Tailscale account; the app on Mac, iPhone and Android; the Mac awake while testing | Nothing is uploaded to a host; valid HTTPS certificate; phones can install the app and use the microphone |
| B. Cloudflare Pages + Cloudflare Access | **Private and authenticated** (one-time e-mail code) if an Access policy covers *every* preview address | Yes (`*.pages.dev`) | Cloudflare account; Zero Trust free plan; correct policy setup | Hosted copy, always available. Without the Access policy the address is public. An installed iPhone app may need to sign in again when the Access session expires |
| C. Netlify, Vercel or GitHub Pages in a separate project | **Public** (unlisted): anyone with the link can open it. Free-plan password protection is not available on Netlify; Vercel's free protection requires a Vercel login | Yes | An account | An unlisted URL is not private |
| D. Local HTTPS on your Wi-Fi (mkcert) | Devices on your network that trust your certificate | Yes | Installing and trusting a certificate on each phone | Fiddly on iOS; home network only |

- **Recommendation: A.** It is the only option that is private without depending on configuration at a third-party host, and the test data never leaves your devices.
- B is the alternative if you need the preview while the Mac is off.
- **Consequences:**
  - A: installing Tailscale on three devices and running one command (written in docs/PREVIEW.md).
  - Nothing is published until you approve.

### D8 — Experimental release designation and migration notice (Approved; deployment needs final approval)

**Prepared, not active** (in [docs/RELEASE_NOTES_DRAFT.md](docs/RELEASE_NOTES_DRAFT.md)):
- the "Experimental" label wording;
- the release note;
- the description of the migration notice.

The in-app pre-upgrade screen is already implemented: it shows only to existing 0.1 users and offers a backup before their library is upgraded.

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Experimental release**: label in the app (About and Settings) and README, release note with the backup advice, known limitations linked | Honest; lets learners use it while evaluation continues | Some users may be put off by the label |
| B. Wait for the expert review and usability check | More evidence | Delay; 0.1 users stay on 0.1 |
| C. Ordinary release without a label | Simpler | Implies more evidence than exists |

- **Recommendation: A.**
- **Consequences:** the label text goes into the app only when you approve.

### D9 — Informal usability evaluation (Deferred)

**Prepared** in [docs/USABILITY_KIT.md](docs/USABILITY_KIT.md): information sheet, consent statement for informal product feedback, facilitator script, five core tasks, the SUS questionnaire (wording and scoring to be checked against Brooke 1996 before use), observation sheet and debrief.

**No participant has been contacted. Nothing is research data.**

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Informal check with 3–5 people you know, as product feedback, no publication; formal study later under ethics approval** | Fast; improves the app | Not publishable as research |
| B. Treat it as research from the start, with IRB review | Publishable | Weeks of review; consent and data-management plan |
| C. Postpone | No effort | Release without any user evidence |

- **Recommendation: A**, after asking your IRB office whether informal product feedback needs review. I cannot determine this for you.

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
| A23 | Human audio import with manual segmentation only; ~~imported audio and recordings are not in backups~~ (backup part superseded by A36) | No automatic transcription/alignment (Phase 3, unvalidated); keeps backups small; documented in KNOWN_ISSUES |
| A24 | Optional reflection (1–5 self-report) is off by default and never used for scheduling | Respect for the learner's time; self-report is not a validated measure |
| A25 | Activity export is user-initiated and contains no text, audio, titles or voice names | Research-friendly without telemetry (docs/DATA_DICTIONARY.md) |
| A26 | `npm audit fix --force` not applied | It would downgrade vite-plugin-pwa to 1.1.0 (breaking); the 4 moderate findings are in build-time dependencies only |
| A27 | ~~Test coverage tooling not added~~ (superseded by A34) | — |
| A28 | Pronunciation analysis, alignment, pitch/rhythm visualisation and automatic feedback (Priority 3) not implemented | Require validated methods; documented in ROADMAP Phase 3 |
| A29 | `MicRecorder` cancels a microphone request that is still pending when practice pauses or stops; a stream that arrives later is stopped at once | Found in the pre-release review: a pause during microphone start-up could leave the microphone open |
| A30 | When an older Imitatio tab blocks the database upgrade, the app shows a message instead of waiting silently | Found in the pre-release review; tested with fake-indexeddb and in real Chrome |
| A31 | `<main>` is focusable only while the skip link sends focus to it | With a permanent `tabIndex=-1`, WebKit moved focus to `<main>` on every mouse click on a button (found in the WebKit run). ~~A missed first click seen in the same run was traced to inconsistent synthetic mouse coordinates…~~ Corrected by A42: the missed click was an app defect |
| A32 | Recordings that the browser refuses to store are kept for the current page and the learner is told | Safari private browsing cannot store audio in IndexedDB (found by the WebKit run); previously the failure was silent |
| A33 | Segmentation rules: "chap." is an abbreviation; after "a.m.", "p.m.", "etc.", "ecc.", "usw." a capital starts a new sentence; German street abbreviations ("…str. 12"); four-digit years are not German ordinals | Errors found with the multilingual demo texts |
| A34 | Unit coverage measured with `@vitest/coverage-v8@5.1.2` (exact version, dev dependency); supersedes A27 | Requested in the pre-release brief; MIT licence; `npm audit` unchanged |
| A35 | Cross-engine e2e runs use Playwright 1.48 in a separate folder on macOS 12; the project stays on 1.65 | Playwright 1.65 has no browser builds for macOS 12; 1.48 is the last with WebKit and Firefox builds for it |
| A36 | Two backups: "without audio" (JSON, format version 3, now with settings) and "complete" (ZIP: `manifest.json` with SHA-256 for every file, `data.json`, `audio/…`). Supersedes the backup part of A23 | §6 of the stabilization brief. ZIP via fflate (MIT, already a dependency), loaded only when used; audio stored uncompressed and streamed to limit memory |
| A37 | Every restore is one IndexedDB transaction that is explicitly aborted on any error; a complete restore checks free space first and can fall back to restoring without audio | A real defect was found: a failed restore left partial writes. "Nothing is changed if a restore fails" is now tested |
| A38 | Before upgrading a 0.1 library, a one-time screen offers a backup; the 0.1 library is detected with `indexedDB.databases()` and read at its own version, without upgrading | §7: the upgrade is one-way; the backup is the demonstrated way back (testing/upgrade/run.sh restores it in 0.1). No rollback of the database itself is promised |
| A39 | Preview build channel (`IMITATIO_CHANNEL=preview`): own manifest id/name/colour and a banner; isolation comes from a separate origin, not from a different database name | §8; verified by testing/preview/isolation-check.mjs |
| A40 | Unit-test failures are written to `test-logs/unit-failures.jsonl` (name, error, stack, seed, environment); `npm run test:repeat` reruns in shuffled order | §4: the intermittent failure was not reproduced in 35 runs; it stays open in KNOWN_ISSUES |
| A41 | Latin is labelled "Italian voice, Ecclesiastical-style", with a note that it is not Classical pronunciation (option A of D5, wording only) | §2 D5: an Italian approximation must not be presented as authentic Latin |
| A42 | No style on `button:active` | In WebKit any `:active` style change caused a re-layout on mouse-down that moved a button at the bottom of a scrolled page; the click was lost (VALIDATION_REPORT §00). Corrects A31's attribution |
| A43 | e2e options `persistentContext`, `offlineSwitch`, `syntheticMic` (tests/e2e/support.ts); WebKit runs with a persistent profile and an offline-capable test server | WebKit's ephemeral context blocks IndexedDB blobs and `context.setOffline` does not reach the service worker there: these were automation limitations, not app defects |

### Bilingual reading, quick units and visual identity (v0.3, branch `bilingual`, 7 Dec 2026)

| ID | Decision | Reason |
|---|---|---|
| A44 | Work on a new branch `bilingual` from `research-informed`; the frozen 0.2 candidate is unchanged | Your request of 7 Dec asks for new features, which the freeze excludes; a separate branch lifts the freeze for this scope only and keeps 0.2 releasable |
| A45 | Terminology: **"Text to practise" / "Language and accent to practise"** and **"Translation (optional)" / "Translation language"**, instead of "Target" and "Reference" | "Target" is linguists' jargon. "Reference" already means the bibliography (clean-up option "Remove the final References section", About → references) and could be read as "the model to imitate". "Translation" says what learners paste. The code and data use `translation` |
| A46 | The translation is an optional field `translation: { lang, text, source?, alignment? }` on the document. No IndexedDB version change; backup format stays 3 | Documents are stored as whole objects, so adding a field needs no migration. Both directions were tested: 0.3 restores 0.1/0.2 backups; the 0.2 code restores a 0.3 backup and keeps the field even when the document is edited in 0.2 |
| A47 | (Amended by A56.) Sentence alignment by the length-based method of Gale & Church (1993), anchored on chapters, then on paragraphs when both texts have the same number; beads 1–1, 1–0, 0–1, 2–1, 1–2, 2–2, 3–1, 1–3; a diagonal band keeps long texts fast | No dictionary, no network, no external service; language-independent for alphabetic scripts; well understood and testable. Word-level or meaning-based alignment would need models and downloads |
| A48 | Alignment is computed at sentence level only. A phrase shows the translation of its whole sentence; a paragraph shows all of its sentences' translations; both are labelled when the translation covers more than the segment | Phrases cannot be aligned reliably by length; showing a wider translation honestly is better than a wrong partial one |
| A49 | (Superseded by A58.) Manual correction stores the learner's rows with a key of both sentence lists; when either text changes, the automatic alignment is used again and the learner is told | A stored alignment for different sentences could silently pair the wrong text |
| A50 | The translation is never spoken, in any mode or comparison | Your requirement; also keeps prompt/response pairs (CSV) as the only case where another language is spoken |
| A51 | Segment `offset` (character position in its paragraph) added to segments; not part of the id | Exact position mapping between units without changing stored progress, recordings or review items |
| A52 | Unit switch: keeps the place (with a remembered anchor), carries on if playing, waits for an automatic recording to end, is disabled during a manual recording and during a guided routine | Your requirement not to skip content, interrupt recordings or corrupt progress |
| A53 | Palette: teal-green `#39796B` (as suggested; passes 5.1:1 with white text). Amber, blue and red as suggested were too light for text (2.5, 4.3 and 4.1:1); each role now has a soft tint, a mark colour (≥ 3:1) and a text colour (≥ 4.5:1), tuned per theme. Checked by `tests/unit/contrast.test.ts` | Accessibility of every text and indicator in light, dark and sepia |
| A54 | (Superseded by A62.) App icons (PNG) and favicon keep their current teal `#2f5d62`; only the in-app logo and the manifest colour follow the new teal | Redrawing the installed icons changes what returning users see on their home screen; left for your decision (see the 0.3 report) |

### Release refinements (v0.3, 7 Dec 2026)

| ID | Decision | Reason |
|---|---|---|
| A55 | Text and translation have separate switches in the practice toolbar, giving four views: both, text only, translation only (reverse translation), neither (listening). The Text switch is `practice.hideText` (immersion) and is disabled during a guided routine, which sets it per step. While the text is hidden, the translation follows its own remembered choice (`immersionTranslation`); until the learner chooses, a new immersion hides both. "Reveal translation" shows it for one segment | Your request: independent, simple, directly accessible controls; immersion hides both by default |
| A56 | The alignment is documented as an **adaptation** of Gale & Church (1993): letters and digits instead of all characters, c estimated per text pair, split priors, added 3–1/1–3, a band, paragraph anchors only when counts match, and a one-pass cognate signal simplified from Simard et al. (1992), who used a second pass. Details and measured results in docs/ALIGNMENT.md | The paper fixes c = 1 for European pairs and aligns paragraphs first; Imitatio must work for any pair and for texts whose paragraphs differ. The cognate signal raised French→Portuguese from 4/8 to 7/8 sentences on the test passages and changed nothing else |
| A57 | Each row has a status: checked (saved by the learner), automatic (one-to-one, plausible lengths), approximate (grouped differently, \|δ\| > 1.64, or between doubtful rows), unmatched. Practice labels approximate translations and links to Check alignment; saving there marks every row as checked | Never present an uncertain alignment as exact. Every wrong row in the four test passages is labelled |
| A58 | A correction stores the sentence ids of both texts and the checked rows. After an edit, an ordered diff (ids compared without their occurrence suffix) keeps every row whose sentences are unchanged; only the gaps are aligned again, unchecked. The edit page says what happened | Editing either text must not silently discard corrections; repeated sentences must not shift the mapping |
| A59 | Translation languages are a longer list than practice languages (a translation needs no voice), with right-to-left display for Arabic, Persian, Urdu and Hebrew. Scripts without capitals are split at their own sentence marks by a deterministic rule (not `Intl.Segmenter`, which differs between browsers and would change sentence ids across devices). "Each line is one sentence" is offered for any translation and suggested for Thai | Support more written languages without text-to-speech, and keep saved alignments valid on every device |
| A60 | Large screens: translation beside (default) or below the practice text (Settings); phones always below. Long translations (over 160 characters) are left-aligned with a 62-character line | Your request for stacked and side-by-side layouts and comfortable long translations |
| A61 | A restore that leaves out damaged translations or corrected alignments says how many, in both the JSON and the complete (ZIP) restore | Your request; the documents themselves are always restored |
| A62 | Favicon, PWA icons (192, 512, 512 maskable) and Apple touch icon redrawn in the new teal `#39796B` with the same glyph. The old favicon's C2PA content-credentials block is not carried over, because its signature covered the old file and would no longer verify | Your approval of A54's change (7 Dec) |

## Human approvals log

| Date | Item | Decision |
|---|---|---|
| 6 Dec 2026 | D1, D2, D4 | Option A (provisional direction) |
| 6 Dec 2026 | D6 | Local commits on `research-informed` approved; push, merge and deploy still need approval |
| 6 Dec 2026 | D3, D5, D7, D8, D9 | Asked for recommendations and preparation only |
| 7 Dec 2026 | D3 | MIT preferred, conditional on ownership and dependency checks; not applied |
| 7 Dec 2026 | D5 | Option A |
| 7 Dec 2026 | D6 | Prepare branch for remote review after pre-push checks; no merge, no deploy |
| 7 Dec 2026 | D7 | Tailscale Serve; no Funnel |
| 7 Dec 2026 | D8 | Experimental designation and upgrade notice approved; deployment after device testing and final approval |
| 7 Dec 2026 | D9 | Deferred; no recruitment |
| 7 Dec 2026 | Freeze | Only fixes for defects, data loss, accessibility, significant usability |
| 7 Dec 2026 | Bilingual learning, quick unit control, visual identity | Requested by you; implemented on branch `bilingual` (A44). Local commits only; no push, merge or deploy |
| 7 Dec 2026 | A45 terminology, A53 palette, A54 icon change, minimalist design | Approved by you; icons redrawn (A62) |
| 7 Dec 2026 | Publication of 0.3.0 | Requested, conditional on licensing, device testing and data preservation being resolved; see RELEASE_READINESS |
