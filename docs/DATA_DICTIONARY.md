# Data dictionary: activity export

Imitatio can export practice activity for the learner's own records, or for a study the learner has chosen to join (Progress → *Export activity data*).

- Export happens **only** when the learner presses a button. A file is saved on the device; nothing is sent anywhere.
- There is no automatic telemetry.

Source: `src/core/researchExport.ts`. Schema `imitatio-activity`, schema version **1**, introduced in app version 0.2.0.

## What is never exported

- Document titles and text, segment text, prompts and transcripts.
- Audio files and recordings.
- The free-text note of a reflection.
- Voice names, device information, user names, e-mail addresses, IP addresses and locations.

Identifiers (`session_id`, `doc_id`, `segment_id`) are random or hash-based values generated on the device. They link records within one export but do not identify a person.

**Caveat.** Timestamps and language codes are exported. Combined with other information, a pattern of practice times could in principle relate to a person. Studies should treat exports as pseudonymous data.

## Kinds of value

| Kind | Meaning |
|---|---|
| **Measured** | Recorded directly from events in the app (for example playback start and end) |
| **Setting** | The value of a setting at the end of the session |
| **Estimate** | Derived from other values. It does not show that something happened |
| **Counted** | Count of discrete events |
| **Self-report** | The learner's optional answer. A perception, not a validated measure |

## Files

- **Sessions (CSV):** one row per session, with the columns in §1. Encoding is UTF-8, with comma separators and CRLF line endings (RFC 4180). Text values that begin with `=`, `+`, `-` or `@` are prefixed with `'`, so that spreadsheet programs do not execute them as formulas.
- **All activity (JSON):**

  ```
  {
    schema: "imitatio-activity",
    schemaVersion: 1,
    appVersion,
    exportedAt,
    note,
    sessions: [ …rows as in §1… ],
    daily: [ …§2… ],
    reviewItems: [ …§3… ]
  }
  ```

**When a session is recorded.**
- A session starts when practice starts on a document, and ends when the learner leaves the practice screen, changes document, or finishes.
- Sessions with less than 3 s of active time and no playback or review are discarded as accidental.
- Sessions in which no practice ran at all are not saved.

## 1. Session variables

| Variable | Type | Kind | Description |
|---|---|---|---|
| `session_id` | string | — | Random local identifier of the session |
| `doc_id` | string | — | Random local identifier of the document practised |
| `doc_lang` | string | Setting | Document language and accent code (for example `en-US`, `fr-FR`, `la`); empty if the document was deleted |
| `date` | YYYY-MM-DD | Measured | Local calendar date when the session started |
| `started_at` | ISO 8601 (UTC) | Measured | Session start |
| `ended_at` | ISO 8601 (UTC) | Measured | Session end |
| `active_s` | number (s, 0.1) | Measured | Time the practice engine was running; pauses and hidden-tab time excluded |
| `modes` | string | Measured | Practice modes used, in order of first use, joined by `+` (`listen`, `repeat`, `shadow`) |
| `guided_preset` | string | Setting | `beginner`, `intermediate`, `advanced` or `custom` if a guided routine was used; empty otherwise |
| `review_session` | boolean | Setting | `true` if the session practised due review items |
| `listen_s` | number (s) | Measured | Total model playback time (synthetic voice or imported audio), including shadowed playback |
| `speak_opportunity_s` | number (s) | **Estimate** | Time the learner had to speak: Repeat-mode turns plus shadowed playback. Manual turns are capped. **Not evidence that the learner spoke** |
| `recorded_s` | number (s) | Measured | Duration of the learner's recordings made in the session |
| `plays` | integer | Counted | Number of model playbacks (each repetition counts) |
| `segments_completed` | integer | Counted | Segment completions; a segment practised twice counts twice |
| `reviews_rated` | integer | Counted | Review ratings given during the session |
| `rate` | number | Setting | Speech rate (0.5–1.5; 1 = the voice's default). Voices interpret rates differently |
| `unit` | string | Setting | Segment unit: `phrase`, `sentence` or `paragraph` |
| `repetitions` | integer | Setting | Plays per segment |
| `pause_mode` | string | Setting | `proportional`, `fixed` or `manual` |
| `pause_multiplier` | number | Setting | Multiplier of measured audio duration (proportional mode) |
| `pause_prep_s` | number (s) | Setting | Preparation time added to the proportional pause |
| `pause_min_s` | number (s) | Setting | Minimum proportional pause |
| `pause_max_s` | number (s) | Setting | Maximum proportional pause |
| `pause_fixed_s` | number (s) | Setting | Pause length in fixed mode |
| `recording_on` | boolean | Setting | Recording during practice was on |
| `text_hidden` | boolean | Setting | Text hidden (immersion) |
| `self_confidence` | 1–5 or empty | Self-report | "Confidence speaking" (1 = not at all, 5 = very) |
| `self_comfort` | 1–5 or empty | Self-report | "Comfort with the pronunciation" (1 = not at all, 5 = very) |
| `self_difficulty` | 1–5 or empty | Self-report | "Difficulty reproducing the speech" (1 = very easy, 5 = very hard) |
| `self_satisfaction` | 1–5 or empty | Self-report | "Satisfaction with this session" (1 = not at all, 5 = very) |
| `app_version` | string | — | Imitatio version that recorded the session |

Settings are the values at the end of the session. If settings changed during a session, earlier values are not recorded.

The wording of the reflection questions is defined in `src/ui/components/common.tsx` (`ReflectionForm`) and is the reference for the exact text.

## 2. Daily variables (`daily`)

Daily totals are summed across documents and sessions. Records from app version 0.1 lack the last three fields, which are exported as 0.

| Variable | Type | Kind | Description |
|---|---|---|---|
| `date` | YYYY-MM-DD | — | Local date |
| `listenMs` | integer (ms) | Measured | Model playback time |
| `speakMs` | integer (ms) | **Estimate** | Speaking opportunity, as `speak_opportunity_s` |
| `segments` | integer | Counted | Segment completions |
| `plays` | integer | Counted | Model playbacks (from 0.2.0) |
| `recordedMs` | integer (ms) | Measured | Recording time (from 0.2.0) |
| `reviews` | integer | Counted | Ratings of already-marked segments that day, at most one per segment per day; the first marking of a segment is not counted (from 0.2.0) |

## 3. Review items (`reviewItems`)

| Variable | Type | Kind | Description |
|---|---|---|---|
| `doc_id` | string | — | Document identifier |
| `segment_id` | string | — | Hash-based segment identifier; no text |
| `lang` | string | Setting | Language code |
| `status` | string | Self-report | `needs`, `getting` or `comfortable` (the learner's own label) |
| `step` | integer 0–4 | Derived | Position on the interval ladder (1, 3, 7, 14, 30 days) |
| `due` | YYYY-MM-DD | Derived | Next due date |
| `last_reviewed` | YYYY-MM-DD or empty | Measured | Last date the item was rated |
| `days_rated` | integer | Counted | Number of distinct days on which the item was rated |

## Interpretation notes for researchers

- `active_s` and `listen_s` are reliable for time spent with the app open and practising. They do not show attention.
- `speak_opportunity_s` is an upper bound on practice speaking, not a measure of speaking.
- Self-reports are single items on 1–5 scales, chosen for the learner's own reflection. They are not validated psychometric instruments and should not replace a validated questionnaire in a study.
- Learners can delete data at any time, and exports reflect only what is on the device at export time.
- Backups (Settings → Export backup) are a different file. They contain the learner's documents, and are **not** suitable for research.
