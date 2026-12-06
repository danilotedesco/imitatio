# Scientific foundations

This document explains what research Imitatio draws on, what that research does and does not show, and how each feature relates to it. It is written for teachers, researchers and reviewers. A plain-language version for learners is in the app (Settings → *Learning methods and scientific foundations*).

**Status, December 2026.** Imitatio is *research-informed*: its practice methods (listening, imitation, repetition, shadowing, self-recording, spaced review) have support in the second-language (L2) literature. **The effectiveness of Imitatio itself, as an integrated application, has not been studied.** Nothing here should be read as evidence that Imitatio improves pronunciation, fluency or confidence. A proposed study is in [VALIDATION_PLAN.md](VALIDATION_PLAN.md).

---

## 1. How the literature was verified

| Level | Meaning |
|---|---|
| **M** (metadata) | Authors, year, title, journal, volume, pages and DOI checked against Crossref and the publisher's landing page. |
| **A** (abstract) | M, plus the publisher's abstract was read. Numbers quoted below come from the abstract only. |
| **F** (full text) | M + A, plus the full article was read. |
| **S** (secondary) | Content known only from a secondary source (a thesis, a catalogue entry, a citing article); treated as provisional. |

**No full texts were available to this review.** Publisher full-text pages returned access errors (HTTP 403) from the environment used, and no institutional access was available. Every reference below is therefore verified at level M or A at most. Details of design, samples, languages and limitations that are not in an abstract are marked *not verified*. Section 8 lists what the project owner should obtain to complete the verification.

---

## 2. Pedagogical framework

Imitatio supports one cycle of independent practice on material the learner chooses:

**Listen → Understand → Imitate → Repeat → Reflect → Refine → Review**

| Step | In Imitatio | Main research strand |
|---|---|---|
| Listen | Listen mode; hidden-text option; guided steps 1–2 | Shadowing and listening (Hamada 2019); perception before production (general SLA; not specifically verified here) |
| Understand | The learner chooses material they understand; the guide says so | Design advice; no verified study |
| Imitate | Repeat mode (listen, then speak); Shadow mode (speak along) | Shadowing reviews and studies (Whitworth & Rose 2025; Foote & McDonough 2017; Shao et al. 2023) |
| Repeat | Repetitions per segment; repeating a passage over a session | Repetition and fluency (de Jong & Perfetti 2011, which concerns task repetition rather than sentence repetition) |
| Reflect | Recording and listening back; optional self-report | Self-monitoring; no verified study of self-recording specifically in this review |
| Refine | Marking difficult segments; slowing down and speeding up | Design choice informed by instruction research (Lee et al. 2015; Saito & Plonsky 2019) |
| Review | Spaced review queue (1, 3, 7, 14, 30 days) | Spacing in L2 learning (Kim & Webb 2022). The intervals themselves are a design choice. |

**Target of practice.** Following Derwing & Munro (1997) and later work, the aim is to be easily understood (*comprehensibility*, *intelligibility*) and to speak more fluently and comfortably. It is not to lose an accent: accentedness is partly independent of being understood. Imitatio's wording avoids presenting an accent as an error.

**What Imitatio does not do.** It gives no corrective feedback, no explicit phonetic instruction and no automatic assessment. Several meta-analytic findings concern instruction *with* those elements (Lee et al. 2015), so they apply to Imitatio only indirectly.

---

## 3. The practice methods

**Listening.** The learner hears a segment or passage read aloud, with or without the text. The aim is attentive listening to grouping, linking, stress and melody before production. In shadowing pedagogy, repeated listening is usually a first step (Hamada 2019, abstract: shadowing is suggested as a starting point for beginners' listening).

**Listen and repeat (delayed imitation).** The learner hears a segment and then repeats it in a pause. The pause length is `clamp(audio × multiplier + preparation, minimum, maximum)`. This formula is a design choice (see [PEDAGOGICAL_DESIGN.md](PEDAGOGICAL_DESIGN.md) §4), not a research-derived value.

**Shadowing (simultaneous imitation).** The learner speaks along with the model, slightly behind it, without waiting. This is distinct from repetition. Imitatio offers a get-ready countdown and recommends headphones. The study by Shao et al. (2023) used *choral repetition*, which is close to but not necessarily identical with shadowing as defined by Hamada (2019).

**Self-recording and comparison.** The learner records an attempt and plays the model, their recording, or both. There is no automatic scoring. This supports self-monitoring. This review did not verify a study testing self-recording on its own.

**Difficult-segment review.** The learner labels segments "Needs practice", "Getting comfortable" or "Comfortable". These are learner judgements, not measurements.

**Spaced review.** Marked segments return after 1, 3, 7, 14 or 30 days. Kim & Webb (2022) found a spacing advantage in L2 learning in general. That meta-analysis does not test these intervals or pronunciation review specifically.

**Authentic audio.** Learners can import a recording of a human speaker and split it into segments by hand. This addresses a limit of synthetic speech; see §6.

---

## 4. Verified literature

### 4.1 The eight initial references

**1. Whitworth, B., & Rose, H. (2025).** A systematic review of research on the use of shadowing for second language pronunciation teaching. *Research Synthesis in Applied Linguistics, 1*(2), 239–269. https://doi.org/10.1080/29984475.2025.2546827
- Verification: **M**. The abstract was not visible.
- Related source (**S**): an Oxford MSc thesis by Whitworth (2024; https://doi.org/10.5287/ora-dppaj9m8d) reports a systematic review of 44 studies with narrative synthesis. It found inconclusive results for segmental features and an over-reliance on controlled tasks. **The published 2025 article may differ from the thesis; its findings are not verified here.**
- Relevance: the most direct synthesis of shadowing research for pronunciation. Owner action: obtain the full text.

**2. Foote, J. A., & McDonough, K. (2017).** Using shadowing with mobile technology to improve L2 pronunciation. *Journal of Second Language Pronunciation, 3*(1), 34–56. https://doi.org/10.1075/jslp.3.1.02foo
- Verification: **A**.
- Design (abstract): 16 learners shadowed on iPods for 8 weeks, at least 4 times a week for at least 10 minutes. 22 listeners rated the speech. Learners improved on all measures except accentedness.
- Not verified: the L1 and L2 backgrounds beyond English as the target, the control condition, and the exact outcome tasks.
- Relevance: closest to Imitatio's use case (independent, mobile, self-paced shadowing). It is a small sample, and the gains in comprehensibility and fluency did not come with reduced accentedness.

**3. Lee, J., Jang, J., & Plonsky, L. (2015).** The effectiveness of second language pronunciation instruction: A meta-analysis. *Applied Linguistics, 36*(3), 345–366. https://doi.org/10.1093/applin/amu040
- Verification: **A**.
- Findings (abstract): 86 reports; d = 0.89 within groups and 0.80 between groups. Effects were larger with longer interventions, with feedback, and on controlled measures.
- Relevance: pronunciation instruction generally helps. However, the moderators that favour larger effects (feedback, controlled outcome measures) are partly absent from Imitatio (no feedback) or point to a measurement caveat (controlled tasks overstate transfer).

**4. de Jong, N., & Perfetti, C. A. (2011).** Fluency training in the ESL classroom: An experimental study of fluency development and proceduralization. *Language Learning, 61*(2), 533–568. https://doi.org/10.1111/j.1467-9922.2010.00620.x
- Verification: **M**. Content only from secondary descriptions (**S**): a repeated-speaking task (4/3/2 format), with fluency gains and some transfer.
- Relevance: indirect. It concerns repeating a *spontaneous speaking task*, not repeating model sentences. Its findings cannot be transferred to sentence imitation without further evidence.

**5. Liakin, D., Cardoso, W., & Liakina, N. (2017).** The pedagogical use of mobile speech synthesis (TTS): Focus on French liaison. *Computer Assisted Language Learning, 30*(3–4), 325–342. https://doi.org/10.1080/09588221.2017.1312463
- Erratum: a correction exists (https://doi.org/10.1080/09588221.2017.1356086). **Its content could not be read.**
- Verification: **M**. Design known from a catalogue description (**S**): three groups of L2 French learners, two months, pretest and posttest, focused on liaison.
- Relevance: shows that synthetic speech has been used for a specific pronunciation feature. It does not establish that TTS in general, or any particular voice or language, is an adequate model.

**6. Hamada, Y. (2019).** Shadowing: What is it? How to use it. Where will it go? *RELC Journal, 50*(3), 386–393. https://doi.org/10.1177/0033688218771380 (online 2018)
- Verification: **A**.
- Content (abstract): a conceptual and practical overview of shadowing. It suggests that beginners can start with shadowing for listening.
- Relevance: definitions and procedures. This is a practitioner-oriented overview, not an empirical study.

**7. Kim, S. K., & Webb, S. (2022).** The effects of spaced practice on second language learning: A meta-analysis. *Language Learning, 72*(1), 269–319. https://doi.org/10.1111/lang.12479
- Verification: **A**.
- Findings (abstract): 98 effect sizes from 48 experiments, N = 3,411. Spacing had a medium-to-large effect. Longer gaps were better on delayed tests. Equal and expanding schedules performed about the same.
- Relevance: supports spreading practice across days. It does **not** validate Imitatio's specific 1/3/7/14/30-day schedule, and it says little about pronunciation specifically (the share of pronunciation studies was not verified). Because equal and expanding schedules were similar, the expanding pattern is a convenience rather than a requirement.

**8. Shao, Y., Saito, K., & Tierney, A. (2023).** How does having a good ear promote instructed second language pronunciation development? Roles of domain-general auditory processing in choral repetition training. *TESOL Quarterly, 57*(1), 33–63. https://doi.org/10.1002/tesq.3120 (online 2022; CC BY)
- Verification: **A**. The article is open access, but the full text was not read in this review.
- Findings (abstract): 47 Chinese learners of English did two weeks of choral repetition training. All became more comprehensible. Gains in nativelikeness were related to individual audio-motor integration ability.
- Relevance: supports imitation practice and highlights individual differences: the same practice will not help every learner equally.

### 4.2 Additional references found

| Reference | Verification | What it contributes |
|---|---|---|
| Saito, K., & Plonsky, L. (2019). Effects of second language pronunciation teaching revisited: A proposed measurement framework and meta-analysis. *Language Learning, 69*(3), 652–708. https://doi.org/10.1111/lang.12345 | A | 77 studies. Effects are clearest for specific features in controlled speech, and unclear for global or spontaneous measures. This is the main caveat for transfer. |
| Thomson, R. I., & Derwing, T. M. (2015). The effectiveness of L2 pronunciation instruction: A narrative review. *Applied Linguistics, 36*(3), 326–344. https://doi.org/10.1093/applin/amu076 | A | 75 studies. Most targeted nativelikeness; read-aloud assessment dominated; few used spontaneous measures. |
| Derwing, T. M., & Munro, M. J. (1997). Accent, intelligibility, and comprehensibility: Evidence from four L1s. *Studies in Second Language Acquisition, 19*(1), 1–16. https://doi.org/10.1017/S0272263197001010 | A | Accent, intelligibility and comprehensibility are related but partly independent. This is the basis for not treating accent as error. |
| Levis, J. M. (2005). Changing contexts and shifting paradigms in pronunciation teaching. *TESOL Quarterly, 39*(3), 369–377. https://doi.org/10.2307/3588485 | M | Intelligibility versus nativeness principles (content not verified here). |
| Amrate, M., & Tsai, P.-h. (2025). Computer-assisted pronunciation training: A systematic review. *ReCALL, 37*(1), 22–42. https://doi.org/10.1017/S0958344024000181 | A | 30 CAPT studies (1999–2022). Few used global measures; most involved adults, English and segmentals. |
| Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380. https://doi.org/10.1037/0033-2909.132.3.354 | M | General spacing literature (content not verified here). |
| Bangor, A., Kortum, P. T., & Miller, J. T. (2008). An empirical evaluation of the System Usability Scale. *International Journal of Human–Computer Interaction, 24*(6), 574–594. https://doi.org/10.1080/10447310802205776 | M | For the usability protocol (SUS). |
| Brooke, J. (1996). SUS: A "quick and dirty" usability scale. In P. W. Jordan et al. (Eds.), *Usability evaluation in industry* (pp. 189–194). Taylor & Francis. | S (cited by Bangor et al. 2008) | The original SUS. Its scoring procedure was not checked against the original text in this review. |

Searches did not identify a controlled study of a self-paced TTS-based listen-repeat-shadow application comparable to Imitatio. This is not proof that none exists: database access was limited to open web search and Crossref.

---

## 5. Feature-to-evidence matrix

Classifications are **qualitative judgements** by the development team, not a formal evidence-grading system:
- **DR**: directly relevant evidence;
- **IR**: indirectly relevant evidence;
- **TS**: theoretical support;
- **LM**: limited or mixed evidence;
- **DC**: experimental design choice;
- **NV**: no verified evidence.

Three kinds of claim are kept apart:
1. **Method**: evidence that a learning method helps.
2. **Implementation**: evidence that this way of implementing it (TTS voices, timing, an app) works.
3. **Imitatio**: evidence that Imitatio helps. **This is not established for any row.**

| Feature | Pedagogical objective | Learning mechanism | Supporting reference(s) | Study design | Population / language | Main findings | Limitations | Applicability to Imitatio | Classification (method / implementation) | Implementation implications | Validation requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Shadowing mode | Comprehensibility, fluency, prosody | Simultaneous perception–production; audio-motor coupling | Whitworth & Rose 2025; Foote & McDonough 2017; Hamada 2019; Shao et al. 2023 | Systematic review; small pre-post; conceptual; training study | Mostly English as L2 (Foote: learners of English; Shao: Chinese L1) | Gains in comprehensibility and fluency; accentedness unchanged (Foote); gains vary with auditory ability (Shao) | Small samples, short durations, controlled outcome tasks, few delayed tests | Close match (independent shadowing on a device), but with human recordings and not TTS | **LM** to DR (method) / **IR** (implementation: TTS model) | Separate from repetition; slower first; headphones advice; no accuracy claims | Expert review of instructions; pilot with blinded comprehensibility ratings |
| Listen-and-repeat mode | Imitation of segments and prosody | Delayed imitation; rehearsal | Lee et al. 2015; Saito & Plonsky 2019; Thomson & Derwing 2015 | Meta-analyses, narrative review | Mixed languages, mostly English | Instruction is generally effective; clearer on controlled tasks | Effects partly depend on feedback and explicit teaching, which Imitatio lacks | Partial: Imitatio provides practice without feedback | **IR** / **NV** (implementation) | Keep claims modest; recommend free speaking practice too | Compare with a no-repeat condition in a pilot |
| Adaptive pause `clamp(audio×mult + prep, min, max)` | Enough time to respond without long idle gaps | Time for planning and articulation | None specific | — | — | — | No study found on optimal repetition pause length | Formula and defaults are heuristic | **DC** | Learner can adjust everything, add time, extend, use manual mode | Usability: do pauses feel right (too short or too long)? |
| Repetitions per segment | Automatisation | Repeated production | de Jong & Perfetti 2011 (task repetition) | Classroom experiment | ESL | Fluency gains from repeated speaking (secondary source) | Concerns spontaneous tasks, not sentence imitation | Indirect | **IR** / **TS** | Default 1–2, capped at 20 | Pilot outcome on fluency measures |
| Guided routine (listen → read → repeat → shadow → record → compare → mark) | Scaffolded progression in one session | Sequencing from perception to production | Hamada 2019 (shadowing steps); general instructional design | Conceptual | — | Suggests listening and staged shadowing procedures | Specific sequence and presets not tested | Plausible scaffolding | **TS** / **DC** (presets) | Every step can be skipped or reordered; presets are not CEFR levels | Expert review of sequence; usability of routine |
| Speed progression (slower → natural) | Make imitation manageable, then approach natural speech | Reduced load at lower rate | None verified | — | — | — | TTS slow speech may distort prosody; varies by voice | Heuristic | **DC** | Clear wording that rates vary per voice | Expert listening check of slowed voices per language |
| Self-recording and comparison | Self-monitoring; noticing differences | Comparison of own output with model | No study verified in this review | — | — | — | Learners may not notice what differs; risk of reinforcing errors without feedback | Useful affordance, unproven | **TS** / **NV** | No scores; prompts for what to listen for; headphones advice | Expert review; usability; pilot qualitative data |
| Difficult-segment marking | Focus practice where needed | Self-assessment; selective practice | No specific study verified | — | — | — | Self-judgement may be inaccurate | Learner-controlled | **DC** | Labels are learner judgements; never shown as scores | Usability; agreement of self-ratings with listener ratings (research question) |
| Spaced review (1/3/7/14/30 days) | Retention and consolidation over time | Distributed practice | Kim & Webb 2022; Cepeda et al. 2006 | Meta-analyses | L2 learning broadly; verbal recall broadly | Spacing helps; longer gaps better for delayed tests; equal ≈ expanding | Not pronunciation-specific; schedule not tested | Supports spreading practice, not the exact intervals | **IR** (method) / **DC** (intervals) | Intervals labelled as illustrative defaults; review optional | Retention outcome in a delayed post-test |
| Synthetic voices (TTS) as the model | Unlimited models for any text | Exposure to a model | Liakin et al. 2017 | Three-group pre/post (secondary source) | L2 French, liaison | TTS can support a specific feature | One feature, one language; voices differ greatly by device | Limited; quality depends on device voice | **LM** | Voice choice; labels for other-accent and online voices; Latin labelled as approximation | Expert listening check per language/voice |
| Human audio import | Authentic model speech | Exposure to natural prosody | Studies above used human models (Foote; Shao, not verified in detail) | — | — | — | Manual segmentation; no alignment | Brings practice closer to the studied conditions | **IR** | Manual split, optional transcript | Usability of segmentation |
| Hide text (immersion) | Listening without reading | Attention to sound | Hamada 2019 (listening-first) | Conceptual | — | — | — | Option, not default | **TS** | Optional | — |
| Optional reflection (confidence, comfort) | Awareness of progress and affect | Self-reflection | No study verified here | — | — | — | Self-report is not a validated measure | Optional, off by default | **NV** (as outcome) | Not labelled as a measure; not used for scheduling | Possible use in a study with a validated instrument |
| Progress (time, plays, segments) | Motivation and record-keeping | — | — | — | — | — | Speaking time is an estimate | Descriptive only | **DC** | Measured and estimated values shown separately; no streaks | Validate that values match logs (done technically) |
| Accent-neutral wording; comprehensibility focus | Appropriate goals | — | Derwing & Munro 1997; Levis 2005 | Experimental (D&M) | Four L1s, English | Accent partly independent of intelligibility and comprehensibility | — | Shapes wording | **DR** (for the framing) | No "native-like" goals or scores | Expert review of wording |

**Overall.** The *methods* have limited-to-moderate support, strongest for imitation and shadowing practice improving comprehensibility and fluency on controlled tasks. Support for the *specific implementation* (synthetic voices, timing formulas, review intervals, an unsupervised app) is indirect or absent. Support for *Imitatio itself* does not exist yet.

---

## 6. Limitations and risks

- **Transfer.** Most studies measured read-aloud or controlled speech. Gains may not transfer to spontaneous speech (Saito & Plonsky 2019; Thomson & Derwing 2015). Imitatio's guide advises free speaking practice as well.
- **No feedback.** Imitatio does not tell learners what to change. Without a teacher, learners may practise errors. Recording and comparison help only to the extent that learners can perceive differences, and this varies (Shao et al. 2023).
- **Synthetic models.** TTS quality, accent and prosody vary by device and voice. Slowed TTS may not resemble slow human speech. Latin has no native voice; an Italian voice is used and labelled as an approximation.
- **Small, short studies.** The shadowing literature relies on small samples and short interventions.
- **Population.** Evidence is dominated by adult learners of English.
- **Self-report.** Confidence and difficulty ratings are perceptions.
- **Unverified details.** Several points are verified only from metadata or secondary sources (§4).

## 7. Unresolved scientific questions

1. Does unsupervised practice with synthetic voices yield comprehensibility gains comparable to practice with human recordings?
2. What pause length after a model segment best supports imitation, and does it differ by proficiency?
3. Does self-recording with comparison, without external feedback, add to repetition and shadowing alone?
4. Do learners' own difficulty labels predict listener-rated difficulty?
5. Do gains on practised material transfer to new material and to spontaneous speech?
6. Which spacing schedule suits pronunciation practice on sentences?
7. For which learners (auditory ability, proficiency, L1–L2 pair) is shadowing most and least useful?

## 8. Information needed from the project owner

To raise verification to full text (level F), obtain:
- Whitworth & Rose (2025): full text (the abstract was not visible).
- de Jong & Perfetti (2011): full text (design, sample, outcomes).
- Liakin, Cardoso & Liakina (2017): full text and the erratum (doi:10.1080/09588221.2017.1356086).
- Foote & McDonough (2017): full text (participants' L1, tasks, comparison group).
- Kim & Webb (2022): the moderator results for pronunciation, if any.
- Brooke (1996): original SUS chapter, to confirm the scoring procedure used in the usability protocol.

References in BibTeX: [REFERENCES.bib](REFERENCES.bib).
