# Validation plan

Software testing and educational validation are different activities. Passing tests shows that Imitatio behaves as specified. It does **not** show that learners improve.

This plan has four parts:
1. technical validation;
2. expert pedagogical review;
3. usability evaluation;
4. a proposed study of educational effectiveness.

Results go in [VALIDATION_REPORT.md](VALIDATION_REPORT.md), and only once they exist.

> **Everything in parts 2–4 is a proposal.** No expert review, usability session or study has been carried out, no participants have been recruited, and no ethics approval has been sought.

---

## 1. Technical validation

| Area | Method | Where |
|---|---|---|
| Logic (segmentation, timing, sequencer, review scheduling, sessions, export, storage migration) | Unit tests (Vitest, deterministic clock and fake speaker, fake IndexedDB) | `tests/unit/` |
| Full user flows in a real browser engine | Playwright with Chrome, fake speech engine, fake microphone | `tests/e2e/` |
| Real voices, real microphones, autoplay rules, screen lock, installation, iOS/Android | Manual | [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) |
| Accessibility | Automated checks (accessible names, focus, live regions, contrast calculation) + manual screen reader check | e2e + checklist |
| Privacy | Code review of network use; offline e2e; export contents test; manual network inspection | e2e + checklist |
| Performance | Bundle size, load timing on local preview, 1 MB segmentation time | TESTING.md |

**Exit criterion for a limited pilot:**
- all automated tests pass;
- the manual checklist is completed on at least one iOS device, one Android device and one desktop browser;
- no open defect that loses data or blocks practice.

---

## 2. Expert pedagogical review

**Reviewers.** Two to four people with relevant expertise: language teachers who teach pronunciation, applied linguists, or pronunciation specialists. Ideally at least one should work with a language other than English. Reviewers should not be involved in development.

**Procedure.**
1. Reviewers receive the app (installed or by link), a sample text in a language they teach, and this checklist.
2. They complete:
   - one Listen session;
   - one Repeat session;
   - one Shadow session;
   - one full guided routine;
   - one recording comparison;
   - one review session (they may use "Review today" to make a marked segment due).
3. They read the in-app *Learning methods and scientific foundations* page and [SCIENTIFIC_FOUNDATIONS.md](SCIENTIFIC_FOUNDATIONS.md).
4. They rate each item, give comments, and list any changes they consider necessary before learners use the app.

Rating scale for each item: 1 = serious problem, 2 = needs change, 3 = acceptable, 4 = good, N/A.

| # | Item | Questions for the reviewer |
|---|---|---|
| 1 | Terminology | Are listening, repetition, shadowing, imitation, comprehensibility and fluency used correctly and consistently? |
| 2 | Practice instructions | Are instructions for each mode and guided step clear, accurate and sufficient for independent learners? |
| 3 | Learning modes | Are Listen, Repeat, Shadow and the guided sequence appropriate? Is anything missing or misordered? |
| 4 | Feedback and its absence | Is it clear that Imitatio gives no corrective feedback? Are the "what to listen for" prompts helpful? |
| 5 | Timing controls | Are default pause lengths, the formula, the presets and the speed options reasonable? Are the controls easy to adjust? |
| 6 | Accessibility | Can learners with different needs use the app (keyboard, screen reader, text size, contrast)? |
| 7 | Risk of reinforcing errors | Could unsupervised imitation lead learners to practise errors? Is the advice to seek feedback adequate? |
| 8 | Synthetic speech | For the reviewer's language(s): is the voice an acceptable model? Note problems with prosody, liaison or linking, vowel quality, and slowed speech. Is the Latin approximation adequately disclosed? |
| 9 | Learner levels | Is the app usable by beginners, intermediate and advanced learners? Are the presets sensible starting points? |
| 10 | Scientific accuracy | Are the claims in the app and documentation accurate and appropriately qualified? |
| 11 | Spaced review | Are the labels and the review schedule understandable and pedagogically sensible? |
| 12 | Accent framing | Does the wording avoid treating accent as error? |

**Output.**
- A short report per reviewer.
- A consolidated table of issues by severity.
- The development team's response to each issue (accepted, deferred with reason, or declined with reason).

---

## 3. Usability evaluation (pilot protocol)

**Participants.** 5–8 adult language learners using the target language(s) they study. Include a mix of phone and computer users, and if possible at least one screen-reader or keyboard-only user. Small samples like this are common for finding usability problems; they do not support statistical generalisation.

**Setting.**
- Participants use their own device; sessions can be in person or remote with screen sharing.
- Think-aloud is encouraged.
- A facilitator observes but does not help unless the participant is stuck for more than 3 minutes. That counts as a task failure.

**Tasks.**

| # | Task | Success criterion |
|---|---|---|
| 1 | Import a text (paste or file) in the language you study | Text saved and practice screen open |
| 2 | Choose a voice and preview it | A voice for the right language selected |
| 3 | Complete a repetition session on three sentences | Three segments completed in Repeat mode |
| 4 | Complete a shadowing session on the same sentences | Shadow mode used for at least three segments |
| 5 | Record yourself on one sentence and compare with the model | Recording made and played back with the model |
| 6 | Make your speaking time longer | Pause length increased (setting or +5 s) |
| 7 | Mark a sentence as difficult, and find it in Review | Item visible in Review |
| 8 | Find how much you have practised this week | Progress page located and figure read correctly |
| 9 (optional) | Start a guided routine and complete at least three steps | Three steps completed |

**Measures.**
- **Task completion**: success, partial or failure.
- **Time on task**: from the facilitator's recording.
- **Errors**: wrong path, wrong setting, unrecoverable states.
- **Perceived ease** after each task: a single question, "How easy or difficult was this task?", rated 1–7.
- **System Usability Scale (SUS)** after all tasks.
- **Qualitative feedback**: what was confusing or useful, and what is missing.

**SUS.**
- Ten items, each rated on a 5-point agreement scale (Brooke 1996). The usual scoring:
  - for odd-numbered items, subtract 1 from the response;
  - for even-numbered items, subtract the response from 5;
  - sum the ten values and multiply by 2.5, giving a 0–100 score.
- *This procedure has not yet been checked against the original source (Brooke 1996). Confirm it before use.*
- Interpretation guidance (for example the adjective ratings of Bangor et al. 2008) should be applied with caution; the SUS score is not a percentage.
- Use the standard English wording, or a published translation where one exists. Note that "system" may be replaced by "app".

**Analysis.**
- Descriptive only: completion rates per task, median time, error counts, and the SUS score per participant with the median.
- Thematic grouping of comments.
- List problems by severity: blocks the task; causes delay or error; cosmetic.

**Ethics and privacy.**
- Informed consent, including for screen and audio recording.
- No recording of the participant's own practice audio unless they agree separately.
- Data stored pseudonymously and deleted after analysis.
- Check whether institutional review is required (for example at the owner's university) before recruiting.

---

## 4. Proposed study of educational effectiveness

*This is a proposal for future research. It has not been conducted, approved or registered.*

### 4.1 Research question

Does structured listening, repetition and shadowing practice with Imitatio improve L2 comprehensibility, intelligibility, fluency and speaking confidence compared with an appropriate comparison condition?

**Secondary questions.**
- Does practice with imported human audio differ from practice with synthetic voices?
- Do gains transfer from practised material to new material and to spontaneous speech?
- Do individual differences (for example proficiency, or auditory processing as in Shao et al. 2023) moderate the gains?

### 4.2 Design

A randomised controlled trial with three measurement points (pre-test, post-test, delayed post-test), using two or three arms:

| Arm | Practice |
|---|---|
| A. Imitatio | Guided routine plus free use of Repeat and Shadow on the course texts; spaced review on |
| B. Active comparison | The same texts and the same total time, with listening and silent reading only, or reading aloud without a model |
| C. (optional) Imitatio with human audio | As A, but with the teacher's recordings instead of synthetic voices |

An active comparison controls for time on task and exposure to the same material. A waitlist control is an alternative if an active control is not feasible, but it is weaker.

### 4.3 Participants

- **Inclusion:**
  - adult learners (18 or over) of one target language (for example English or French) at an intermediate level, as defined by the institution's placement test;
  - access to a smartphone or computer and headphones;
  - informed consent.
- **Exclusion:**
  - self-reported hearing or speech disorders that would affect the outcome measures;
  - concurrent intensive pronunciation instruction.
- **One target language and, if possible, one or two L1 groups**, to limit heterogeneity.

### 4.4 Intervention

- **Duration:** 6–8 weeks. This is comparable to Foote & McDonough (2017, 8 weeks). Longer interventions were associated with larger effects in Lee et al. (2015).
- **Frequency:** at least 4 sessions per week of about 15 minutes, logged by the app.
- **Standardised instructions:**
  - a written guide and a short video;
  - the same texts for all arms (a graded set prepared by teachers);
  - weekly reminders, with no added feedback on pronunciation for any arm.
- **Adherence:**
  - participants submit Imitatio's activity export (CSV/JSON, see [DATA_DICTIONARY.md](DATA_DICTIONARY.md)) each week, by their own action;
  - the export contains no text or audio;
  - adherence is reported from these logs.

### 4.5 Assessment

| When | Tasks |
|---|---|
| Baseline (week 0) | Read-aloud of practised-type text; read-aloud of a novel text; delayed sentence repetition; spontaneous task (picture description or opinion task, 1–2 min); questionnaire on speaking confidence; background questionnaire; optional auditory-processing tasks |
| Post-test (end of intervention) | Same tasks, with parallel forms for the novel and spontaneous tasks |
| Delayed post-test (4–6 weeks later, if feasible) | Same as the post-test |

Recordings are made in a quiet room with the same equipment for all participants.

### 4.6 Outcomes and definitions

| Outcome | Definition | Measure |
|---|---|---|
| **Comprehensibility** | How easy or difficult the speech is for a listener to understand | Listener ratings on a 9-point scale (1 = very easy, 9 = very difficult), following the tradition of Derwing & Munro (1997) |
| **Intelligibility** | How much of the speech a listener actually understands | Orthographic transcription by listeners, scored as the proportion of words correctly transcribed |
| **Accentedness** (secondary, descriptive) | How different the speech sounds from a reference variety | 9-point listener ratings; **reported separately and not treated as a measure of communicative success** |
| **Speech rate** | Syllables per second including pauses | From annotated recordings |
| **Articulation rate** | Syllables per second excluding silent pauses | From annotated recordings |
| **Pause frequency and duration** | Number of silent pauses ≥ 250 ms per minute; mean pause duration; mid-clause vs end-of-clause location | Annotated with Praat or equivalent; the threshold is to be fixed before analysis |
| **Rhythm and intonation** (exploratory) | For example, variability of vowel durations; pitch range and contour at phrase boundaries | Acoustic measures, defined in the pre-registration |
| **Speaking confidence** | Self-reported confidence and anxiety about speaking the L2 | A published, validated questionnaire chosen at the design stage. Imitatio's in-app 1–5 reflection is **not** a validated instrument |

### 4.7 Rating procedure

- **Raters:** 10–20 listeners (for example users of the target language with no training in phonetics) for comprehensibility and accentedness; trained transcribers for intelligibility.
- **Blinding:** recordings are anonymised, and the order of speakers, test times and arms is randomised. Raters do not know the arm or the time point.
- **Rater training:** a familiarisation session with anchor samples not used in the study.
- **Reliability:** report inter-rater reliability with intraclass correlation (ICC) or Cronbach's α for ratings, and with agreement on a double-annotated subset for acoustic annotation.

### 4.8 Sample size

To be determined by a power analysis before recruitment. Assumptions should come from the literature: effect sizes in pronunciation instruction are often moderate to large on controlled tasks (Lee et al. 2015) but smaller or uncertain on spontaneous speech (Saito & Plonsky 2019). Planning for the smaller spontaneous-speech effects is the conservative choice. Allow for attrition (for example 20%). No sample size is fixed here.

### 4.9 Analysis

- Linear mixed-effects models with random effects for participants, raters and items, and fixed effects for arm, time and arm × time.
- Ordinal mixed models as an alternative for rating data.
- Report effect sizes with confidence intervals.
- Pre-register hypotheses, outcomes and the analysis plan, for example on OSF.
- Report adherence, and run a per-protocol sensitivity analysis.

### 4.10 Ethics, consent and data privacy

- Approval by the relevant institutional review board before recruitment.
- Informed consent covering voice recordings, their use by raters, storage and retention.
- Participation must not affect course grades. Participants may withdraw.
- Voice recordings are personal data. Store them encrypted on institutional storage, separate from identity, under a code key held by the investigator.
- Imitatio itself sends nothing. Activity exports are created and submitted by the participant.
- Share data only in de-identified form, and voice recordings only with explicit consent.

### 4.11 What the study would not show

- Effects for other languages, ages or levels than those studied.
- Effects of single features (for example the review schedule) unless they are varied experimentally.
- Effects of unsupervised long-term use beyond the study period.
