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
| **A. Automated technical validation** | Does the code behave as specified in browser engines, with simulated speech and microphones? | 178 unit tests; 37 e2e tests in Chrome (plus 1 on-demand screenshot test); the same suite in WebKit and Firefox (Playwright 1.48); real-Chrome upgrade, blocked-tab and rollback tests; unit coverage report | ✅ Chrome complete. 🟡 WebKit and Firefox: every failure classified (VALIDATION_REPORT §0.3); recording is untestable in WebKit automation |
| **B. Physical-device validation** | Does it work on real phones and computers, with real voices, microphones, installation, screen lock and interruptions? | None yet. Workbook ready: `testing/imitatio-test-workbook.html` | ⬜ 👤 |
| **C. Usability validation** | Can learners use it without help, and do they find it acceptable? | Protocol in VALIDATION_PLAN §3 (tasks, SUS) | ⬜ 👤 |
| **D. Expert evaluation** | Do pronunciation and language-teaching experts judge the design, wording and voices appropriate? | Checklist in VALIDATION_PLAN §2 | ⬜ 👤 |
| **E. Scientific effectiveness validation** | Does using Imitatio improve comprehensibility, fluency or confidence compared with an alternative? | Study proposal in VALIDATION_PLAN §4. Literature at levels M/A/F (SCIENTIFIC_FOUNDATIONS §1) | ⬜ 👤 (proposal only) |

Simulated speech and Chrome's fake microphone are **not** physical-device validation. WebKit automation on macOS is **not** Safari on an iPhone.

## 2. Gate for an experimental public release

An experimental release makes the app public while stating clearly that it is experimental and that its educational effectiveness is unknown. **It does not require layers C–E to be complete.**

| # | Criterion | Status |
|---|---|---|
| R1 | All unit and Chrome e2e tests pass; build succeeds; `npm audit` shows no high or critical findings in shipped code | ✅ (VALIDATION_REPORT §0.2; one unreproduced unit failure noted there) |
| R2 | Cross-engine automated run done; every WebKit/Firefox failure explained as an app defect (fixed or listed in KNOWN_ISSUES) or an automation limitation | ✅ Every failure classified (VALIDATION_REPORT §0.3). Recording in WebKit could not be automated and is left to the device tests (R4) |
| R3 | Upgrade from 0.1 tested in a real browser with existing data; blocked-tab case handled; rollback limitation understood | ✅ (Chrome; VALIDATION_REPORT §0.4). One physical-device upgrade check (D-03) is still recommended |
| R4 | **Every P0 test in the workbook passes** on at least: one iPhone (Safari tab or installed app), one Android phone (Chrome), and one desktop browser (Safari, Chrome or Edge) | ⬜ 👤 |
| R5 | No open Critical or Major failure from R4 | ⬜ 👤 |
| R6 | Microphone indicator observed turning off on pause and stop on at least one phone (R-03) | ⬜ 👤 |
| R7 | Real voice check in at least the languages you will advertise (V-02, V-03, V-04); languages without a usable voice on common devices are labelled in the app or README | ⬜ 👤 |
| R8 | README, About page and store/site text describe the app as experimental and research-informed, with no effectiveness claims; known limitations linked | 🟡 Wording exists ("research-informed", "effectiveness … not yet established"); an explicit "experimental" label awaits decision D8 |
| R9 | Decisions D3 (licence), D6 (merge and deploy) and D8 (release form) taken | ⬜ 👤 |
| R10 | Backup reminder visible before the upgrade for existing 0.1 users (Settings → Export backup) | 🟡 The backup exists; a release note or banner text awaits D8 |

## 3. Gate for a limited user pilot

A small group of known learners, informed consent, no published research data.

- R1–R7 above.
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
- Recordings and imported audio are not in backups. Safari private browsing cannot store them.
- The upgrade to 0.2 is one-way for existing 0.1 data. Fixes after release must be new versions, not a rollback.
- Browsers may clear data of sites that are not installed. Install the app and export backups.

## 6. Current classification

**Ready for internal technical testing; not yet ready for an experimental public release.** The remaining blocking items are all physical-device, voice and decision items (R4–R10). No further automated work is required to start them.
