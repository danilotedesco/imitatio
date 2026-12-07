# Pedagogical design

How Imitatio's practice is designed, which parts rest on research and which are design choices. Evidence details are in [SCIENTIFIC_FOUNDATIONS.md](SCIENTIFIC_FOUNDATIONS.md). This document describes version 0.2.0 as implemented.

## 1. Learning objectives

Imitatio aims to help learners, working independently with material they choose, to:

1. listen attentively to how a text is spoken (grouping, linking, stress, rhythm and melody);
2. imitate spoken models, both after the model (repetition) and with it (shadowing);
3. build fluency and ease on practised material through repetition;
4. monitor their own speech by recording and listening back;
5. return to difficult material over several days;
6. become more confident speaking.

The objectives concern **comprehensibility, fluency and confidence**, not the removal of an accent. Imitatio does not claim to achieve these objectives (see §8).

## 2. Practice modes

| Mode | What happens | Distinguishing feature |
|---|---|---|
| **Listen** | Segments are read aloud in sequence; the current one is highlighted. "Hide text" turns the text off. | No speaking. |
| **Repeat** (listen and repeat) | Each segment is played, then the learner's turn starts with a visible countdown and a screen-reader announcement ("Your turn. N seconds."). | The learner speaks *after* the model. |
| **Shadow** | A get-ready countdown, then the model plays while the learner speaks along. | The learner speaks *during* the model. Headphones recommended. |
| **Guided** | A step-by-step routine over one passage (§3). | Combines the above in a fixed but editable order. |
| **Review** | Plays only the marked segments due today; after each, the learner rates how it felt. | Manual progression; rating moves on. |

Controls available during practice:
- play/pause;
- previous, next and repeat segment;
- **+5 s** (extend the current turn; key `+`);
- **Continue** (end the turn now; also works while paused);
- manual or automatic progression;
- plays per segment (1–10 in the settings; the engine accepts up to 20);
- speed 0.5×–1.5×;
- chapter navigation.

Pausing during a countdown keeps the remaining time. Pausing during playback restarts that segment on resume, because speech engines cannot resume reliably mid-utterance.

## 3. Guided routine

Default order (every step can be turned off, reordered, or given its own speed and repetitions):

| # | Step | Mode | Purpose |
|---|---|---|---|
| 1 | Listen | Listen, text hidden | Meaning and melody first |
| 2 | Read along | Listen, text shown | Link sound and spelling; notice grouping and stress |
| 3 | Repeat | Repeat | Imitation segment by segment |
| 4 | Shadow at a comfortable speed | Shadow, slower | Simultaneous imitation with less load |
| 5 | Shadow at a more natural speed | Shadow | Closer to natural speech |
| 6 | Record yourself | Free reading of the passage, recorded | An independent attempt without the model |
| 7 | Listen back | Compare model and recording | Self-monitoring |
| 8 | Mark for review | Label segments | Choose what to revisit |

The passage is the current paragraph or section.

**Presets.** These are starting points chosen by the developers. They are **not** validated optimal parameters and are **not** CEFR levels.

| Preset | Passage | Repeat pause multiplier | Repeat repetitions | Speeds (listen / read / repeat / shadow-slow / shadow) |
|---|---|---|---|---|
| Beginner | paragraph | 2.0 | 2 | 0.8 / 0.8 / 0.8 / 0.7 / 0.85 |
| Intermediate (default) | paragraph | 1.5 | 1 | 1.0 / 0.9 / 0.9 / 0.85 / 1.0 |
| Advanced | section | 1.2 | 1 | 1.0 / 1.0 / 1.0 / 0.9 / 1.0 |
| Custom | any | any | any | any (0.5–1.5) |

Speeds are relative to the voice's normal rate. Voices interpret rates differently, and some ignore extreme values.

## 4. Timing logic

The learner's turn in Repeat mode is computed from the **measured** duration of the model playback (`src/core/timing.ts`):

```
proportional: pause = clamp(audio × multiplier + preparation, minimum, maximum)
fixed:        pause = N seconds
manual:       wait until the learner presses Continue
```

Defaults are multiplier 1.5, preparation 0.5 s, minimum 1.5 s and maximum 20 s; the fixed default is 3 s. **These values are a design choice, not values established by research** (no study on optimal repetition pause length was found). Learners can change every value, add time during a turn, end it early, or switch to manual mode.

Time credited as "speaking opportunity" in manual mode is capped at `max(maximum pause, 2 × audio, 5 s)`. This keeps an unattended manual turn from inflating statistics.

## 5. Recording and comparison

- The microphone opens only after the learner turns recording on or presses Record. The browser's permission prompt appears the first time.
- In practice mode, the recorder records during the learner's turn or while shadowing, and is **released** (microphone indicator off) whenever practice pauses or stops.
- Compare: **Model**, **Mine**, **Both** (model then recording), **Record attempt**, and **Delete**.
- Only the latest take per segment is kept.
- No automatic scoring, transcription or alignment. Prompts suggest what to listen for: rhythm, pauses, stress, melody, particular sounds.
- Shadowing without headphones records the model voice as well; the app says so.

## 6. Difficult-segment review (spaced review)

**Labels** are the learner's own judgement: *Needs practice*, *Getting comfortable* and *Comfortable*.

**Schedule** (`src/core/review.ts`), using intervals of 1, 3, 7, 14 and 30 days on calendar dates in the learner's local time zone:

| Rating | Next step | First rating ever |
|---|---|---|
| Needs practice | step 0 → due in 1 day | 1 day |
| Getting comfortable | same step | step 0 → 1 day |
| Comfortable | one step up (max 30 days) | step 1 → 3 days |

Edge cases, all covered by unit tests:
- **Re-rating on the same day** recomputes from that day's starting point, so tapping several labels does not climb the ladder.
- **Missed reviews** stay due, sorted with the most overdue first.
- **Dates** are local `YYYY-MM-DD` strings, with day arithmetic in UTC, so daylight-saving changes and time-zone offsets cannot shift a due date.
- **Clock changes:** a due date in the past is simply due; no item is lost.
- **Duplicates:** one item per document and segment; marking again updates it.

The learner can also review an item today, postpone it by a day, or remove it.

**Rationale.** Spacing practice over days is supported for L2 learning generally (Kim & Webb 2022). The particular intervals and ladder are a **design choice**: simple, predictable and easy to explain. Because equal and expanding schedules performed similarly in that meta-analysis, the expanding ladder is not claimed to be better.

## 7. Other design choices

- **Learner control over automation.** Everything automatic can be paused, extended, skipped or switched off.
- **No gamification.** No streaks, points, badges or leaderboards. Progress shows measured activity and estimates, labelled as such.
- **Measured vs estimated.**
  - *Measured*: model playback time, plays, recorded time, active session time (pauses excluded).
  - *Estimated*: "speaking opportunity" (time the learner had to speak).
  - *Self-reported*: optional reflection (confidence, comfort, difficulty, satisfaction on 1–5).
- **Optional reflection.** Off by default (Settings). It is never required, never scored, and never used for scheduling.
- **Human audio.** Learners can import a recording and split it by hand. Imitatio does not transcribe or align the audio.
- **Voices.** Imitatio never silently substitutes an unrelated language.
  - Same-language voices with another regional accent are offered and labelled.
  - Online (vendor-hosted) voices are labelled; the text is sent to the vendor.
  - Latin uses an Italian voice, labelled as an approximation.
- **Accent-neutral language.** Interface text does not describe accents as errors or set native-likeness as the goal.

## 8. Evidence limitations

- The methods have limited-to-moderate support, mainly from small, short studies with controlled outcome tasks and adult learners of English.
- The implementation choices (synthetic voices, pause formula, presets, review intervals, unsupervised use without feedback) are not directly tested.
- Imitatio as a whole has not been evaluated. See [VALIDATION_PLAN.md](VALIDATION_PLAN.md).
- Imitating text is not spontaneous speech. The in-app guide recommends free speaking practice as well.
