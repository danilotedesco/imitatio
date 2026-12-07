# Usability review: daily practice (expert walkthrough)

**Status:** a heuristic walkthrough by the developer (6 December 2026), from the point of view of someone who wants to practise a language every day. Evidence came from the code, the automated runs in Chrome, Firefox and WebKit, and phone-sized viewports.

**It is not a usability test with learners.** Its findings are hypotheses for the informal check ([USABILITY_KIT.md](USABILITY_KIT.md)) and the device tests to confirm or reject.

Severity:
- **A:** can block a task or lose work;
- **B:** causes delay or a wrong choice;
- **C:** polish.

The aim is to stay minimal: most recommendations remove friction or explain better, and none adds a setting.

## Fixed in this round

| Finding | Severity | Change |
|---|---|---|
| In Safari and WebKit with a mouse, pressing "Save and practise" at the bottom of the review screen could do nothing: the press made the page jump, and the button moved away before release | A | Removed the pressed-button style that triggered the jump (VALIDATION_REPORT §00) |
| Importing audio in a private window showed a technical error ("BlobURLs are not yet supported") | B | Plain explanation: private browsing cannot store audio; use a normal window |
| Backups silently left out recordings and audio; several screens said audio is "never" backed up | A | Two clear choices: backup without audio, and complete backup, each with a one-line description of its contents and size |
| Upgrading from 0.1 changed the library without warning and could not be undone | A | One-time screen offering a backup before the update |
| The Latin option read as if it were authentic Latin pronunciation | B | Labelled "Italian voice, Ecclesiastical-style", with a note that it is not Classical pronunciation |

## Findings by area (not changed; for the informal check)

| Area | Observation | Severity | Recommendation (minimal) |
|---|---|---|---|
| Importing documents | Paste and file import are one tap from Home and Library. The review screen asks for title, language and voice together, with clean-up options for files. Clear, but long on a phone: Save is below a 360-px text box | C | Keep. If testers miss Save, add a second Save button at the top of the review screen (no new setting) |
| Language and accent | Accent choice is explicit (e.g. Portuguese Brazil/Portugal). The app labels "other accent" and "online" voices. A missing voice is announced at import | — | Keep. Confirm on devices that the labels are understood (V-02 to V-04) |
| Starting quickly | Home shows "Continue practice" for the last text: one tap to resume | — | Keep |
| Understanding modes | Listen / Repeat / Shadow / Guided are explained in a dismissible Home card and on the About page. On the practice screen the mode buttons have no one-line description | B | A one-line description under the selected mode (text only) |
| Fixed vs adaptive waiting | The pause is "audio length × multiplier", fixed, or manual. The terms are accurate but technical; "+5 s" and Pause rescue a too-short pause | B | Plain wording first: "Pause after each sentence: as long as the sentence × 1.5" before the technical terms |
| Countdown visibility | Large countdown, a "Your turn" announcement, and a single screen-reader announcement per turn | — | Keep; check readability on small phones (C-01) |
| Repetitions | Plays each segment N times; the setting is in the practice settings panel | C | Keep |
| Recording and comparison | "Record me during…" asks for the microphone only on the learner's action. "My recording", "Model" and "Both" compare. A recording that cannot be saved is now explained | — | Check on real phones (R-01 to R-05) |
| Difficult sentences | Mark "Needs practice" → Review on later days with a simple schedule. Clear once found; the Review tab is in the main navigation | — | Keep |
| Resume | Position and mode are saved per text; Home and the Practice tab resume | — | Keep |
| Mobile navigation | Bottom navigation with six items on phones; no horizontal scrolling (automated check) | C | Watch whether six items are too many on small phones; if so, merge Progress into Home rather than adding menus |
| Accessibility | Skip link; names on all buttons; live announcements; WCAG AA contrast (computed). In Safari, links are reached with Option-Tab (browser default). No screen-reader session yet | B (unverified) | VoiceOver session on iPhone (Y-01) |
| Error messages | Most errors say what happened and what to do. Storage errors now distinguish private browsing from full storage | — | Keep the pattern: cause + next step |
| First run | Sample texts in every language; the intro card can be dismissed | — | Keep |

## Not recommended

New settings, streaks or badges; pronunciation scores; account systems. These add complexity without evidence, and some conflict with adopted decisions A18 and A25.
