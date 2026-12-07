# Release readiness

Status on 6 December 2026, for Imitatio 0.2.0 (branch `research-informed`, not pushed, not deployed). The public site still serves 0.1.0.

**Legend:**
- ✅ done, with evidence;
- 🟡 partly done;
- ⬜ not done;
- 👤 needs you or other people.

Nothing here is marked done without a record in [VALIDATION_REPORT.md](VALIDATION_REPORT.md) or a test that can be re-run.

## 1. Five kinds of validation

They answer different questions and cannot replace each other.

| Layer | Question it answers | Evidence so far | Status |
|---|---|---|---|
| **A. Automated technical validation** | Does the code behave as specified in browser engines, with simulated speech and microphones? | 193 unit tests; Chrome, Firefox and WebKit e2e (VALIDATION_REPORT §00); real-Chrome upgrade, recovery and preview-isolation scripts; unit coverage report | ✅ every failure classified (VALIDATION_REPORT §00.2) |
| **B. Physical-device validation** | Does it work on real phones and computers, with real voices, microphones, installation, screen lock and interruptions? | None yet. Workbook ready: `testing/imitatio-test-workbook.html` | ⬜ 👤 |
| **C. Usability validation** | Can learners use it without help, and do they find it acceptable? | Protocol in VALIDATION_PLAN §3 (tasks, SUS) | ⬜ 👤 |
| **D. Expert evaluation** | Do pronunciation and language-teaching experts judge the design, wording and voices appropriate? | Checklist in VALIDATION_PLAN §2 | ⬜ 👤 |
| **E. Scientific effectiveness validation** | Does using Imitatio improve comprehensibility, fluency or confidence compared with an alternative? | Study proposal in VALIDATION_PLAN §4. Literature at levels M/A/F (SCIENTIFIC_FOUNDATIONS §1) | ⬜ 👤 (proposal only) |

Simulated speech and Chrome's fake microphone are **not** physical-device validation. WebKit automation on macOS is **not** Safari on an iPhone.

## 2. Gate for an experimental public release

An experimental release makes the app public while stating clearly that it is experimental and that its educational effectiveness is unknown. **It does not require layers C–E to be complete.** The criteria are grouped by kind, so that each can be worked on by the right person.

### 2a. Technical blockers (automated; must be ✅)

| # | Criterion | Status |
|---|---|---|
| T1 | Unit tests, Chrome e2e and build pass; `npm audit` has no high or critical findings in shipped code | ✅ VALIDATION_REPORT §00 |
| T2 | Every Firefox and WebKit failure classified (app defect fixed or listed; test defect fixed; automation or browser limitation documented), with no assertion weakened | ✅ VALIDATION_REPORT §00.2 |
| T3 | Backups: what each contains is stated on screen; a failed restore changes nothing; complete backup round-trips recordings and imported audio byte for byte | ✅ unit tests (backup.test.ts) and Chrome/Firefox/WebKit e2e |
| T4 | Upgrade from 0.1: backup offered before the one-way upgrade; a failed upgrade leaves 0.1 data intact; the 0.1 backup restores in 0.1 | ✅ unit tests and testing/upgrade/run.sh (real Chrome) |
| T5 | Preview isolated by origin, not by path | ✅ testing/preview/isolation-check.mjs |

No technical blocker is open.

### 2b. Physical-device requirements (need you and real devices)

| # | Criterion | Status |
|---|---|---|
| P1 | **Smoke test and every P0 test in the workbook** pass on one iPhone (Safari tab or installed), one Android phone (Chrome) and one desktop browser | ⬜ 👤 |
| P2 | No open Critical or Major failure from P1 | ⬜ 👤 |
| P3 | Microphone indicator seen turning off on pause and stop on at least one phone (R-03) | ⬜ 👤 |
| P4 | Real voice check in the languages you will advertise (V-02 to V-04) | ⬜ 👤 |
| P5 | Complete backup exported and restored on a phone (D-08); upgrade screen seen once (D-03, recommended) | ⬜ 👤 |

### 2c. Platform limitations (documented, not blocking)

- iOS stops synthetic speech when the screen locks.
- WebKit automation records from a synthetic audio stream; microphone permission prompts and real microphones are covered only by device tests.
- Private browsing (Safari) cannot store audio; the app explains it.
- Browsers may clear data of sites that are not installed.
- On macOS 12 automation uses WebKit 18.0 and Firefox 131/159; these are not Safari on an iPhone.

### 2d. Decisions (you)

| # | Criterion | Status |
|---|---|---|
| G1 | D3 licence, D6 merge and deploy, D8 experimental designation and migration notice | ⬜ 👤 (recommendations in DECISIONS.md; notice drafted in RELEASE_NOTES_DRAFT.md) |
| G2 | README, About page and release text say "experimental", with no effectiveness claims | 🟡 wording ready; the label awaits D8 |

### 2e. Optional improvements (not blocking)

From docs/UX_REVIEW.md: a one-line description of the selected mode; plainer wording for the pause setting; a second Save button on the review screen if testers miss it. Unit coverage of the speech wrappers (TECHNICAL_ASSESSMENT §coverage).

### 2f. Scientific requirements

None for an experimental release, provided there are no effectiveness claims (§4).

## 3. Gate for a limited user pilot

A small group of known learners, informed consent, no published research data.

- Everything in §2a–2d.
- Expert checklist (VALIDATION_PLAN §2) completed by at least one pronunciation or language-teaching expert. ⬜ 👤
- Pilot information sheet and consent, and whether ethics review is needed (decision D9). ⬜ 👤

## 4. Required before any claim about educational effectiveness

None of these is started. Until they are done, Imitatio may say it is *research-informed* (its methods have support in the literature) but **must not** say that it improves pronunciation, accent, fluency or confidence.

| # | Criterion | Status |
|---|---|---|
| E1 | Full texts of the central references read, and claims checked (REFERENCE_ACQUISITION.md, priority 1) | 🟡 5 of 18 at level F; Whitworth & Rose 2025, Foote & McDonough 2017, Lee et al. 2015 and Kim & Webb 2022 still needed |
| E2 | Expert evaluation completed and its recommendations addressed | ⬜ |
| E3 | Usability study (with SUS) completed and its results reported | ⬜ |
| E4 | A preregistered study with a comparison condition, blinded listener ratings of comprehensibility and fluency, a delayed post-test and an adequate sample, approved by an ethics board | ⬜ (proposal in VALIDATION_PLAN §4) |
| E5 | Results analysed and reported, including null or negative results | ⬜ |
| E6 | Claims limited to the population, languages, tasks and duration actually studied | ⬜ |

## 5. Remaining risks to communicate at release

From [TECHNICAL_ASSESSMENT.md](TECHNICAL_ASSESSMENT.md) and [KNOWN_ISSUES.md](../KNOWN_ISSUES.md):
- Voice quality depends on the device, and some languages may have no local voice.
- Without feedback, learners may practise errors. The app gives no pronunciation assessment by design.
- iOS stops synthetic speech when the screen locks.
- Only the complete backup (.zip) contains recordings and imported audio; it contains the learner's voice. Safari private browsing cannot store audio.
- The upgrade to 0.2 is one-way for existing 0.1 data; a backup is offered first and restores in 0.1. No database rollback is promised. Fixes after release must be new versions.
- Browsers may clear data of sites that are not installed. Install the app and export backups.

## 6. Current classification

**Technically ready for an experimental release; not yet released.** No technical blocker is open (§2a). What remains is physical-device testing (§2b) and your decisions (§2d). No further automated work is needed to start them.
