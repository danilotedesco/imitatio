# Informal usability check: materials

**Status: prepared, not started (decision D9).** No participant has been contacted. This kit is for an **informal product check** with 3–5 people you know. It produces feedback for improving the app, **not research data**. Results are not to be published or presented as evidence of usability or effectiveness.

- If you later want publishable results, use the full protocol in [VALIDATION_PLAN.md §3](VALIDATION_PLAN.md) under ethics (IRB) approval.
- **Before the first session, ask your university's IRB office whether informal product feedback from people you know needs review.** Rules differ between institutions.

Contents:
1. Plan
2. Information sheet
3. Consent statement
4. Facilitator script
5. Tasks
6. After-task question
7. SUS questionnaire
8. Observation sheet
9. Debrief questions
10. Handling the notes

## 1. Plan

| Item | Choice |
|---|---|
| People | 3–5 adults who are learning a language Imitatio supports; at least one who mainly uses a phone. Not students you teach or grade (avoids pressure to take part) |
| Device | Their own device, with the preview build (docs/PREVIEW.md) or the public app once released |
| Length | About 30 minutes |
| What is recorded | Your handwritten or typed notes only. **No audio or screen recording**, and no copies of their practice recordings |
| Material | One of the demo texts (`demo/texts/`) in their language, or a short text of their choice |

## 2. Information sheet (give or read before starting)

> **Trying out Imitatio: what this involves**
>
> I am developing Imitatio, a free app for practising listening and speaking in a foreign language by listening to sentences and repeating them. I would like to watch you try it for about 30 minutes, so I can find what is confusing and fix it.
>
> - This is feedback on an app in development, not a test of you or your language skills. There are no right or wrong answers. If something is hard to do, the app needs fixing, not you.
> - You will do a few short tasks and answer a short questionnaire.
> - I will take notes on what happens and what you say. I will not record audio or video, and I will not keep any recordings you make in the app. Those stay on your own device, and you can delete them at the end.
> - Your notes will not include your name. They will be used only to improve the app and will be deleted when that work is finished.
> - Taking part is voluntary. You can stop at any time without giving a reason, and it will not affect our relationship in any way.
> - The app is experimental. It has not been shown to improve pronunciation, and it does not assess your speaking.
>
> Questions at any time: [your name and contact].

## 3. Consent statement (verbal or written)

> I have read (or heard) the information above. I understand that this is informal feedback on an app, that notes without my name will be taken, that nothing is audio- or video-recorded, and that I can stop at any time. I agree to take part.
>
> Name (kept separately from the notes): ____________ Date: ________

Keep this sheet apart from the notes. The notes use a code (P1, P2…).

## 4. Facilitator script

1. Thank them; go through the information sheet and the consent statement.
2. "Please think aloud: say what you are looking for and what you expect. I will mostly stay quiet. If you are stuck for about three minutes, I will help, and we will move on."
3. Open the app on their device. If it is the preview, point out the brown "Preview build" banner.
4. Give the tasks one at a time (section 5). After each task, ask the after-task question (section 6).
5. Then the SUS questionnaire (section 7), then the debrief (section 9).
6. At the end, offer to delete their practice data: **Settings → Delete all data…**

Do not explain features in advance, and do not defend the design. Write down what they say.

## 5. Tasks (read aloud, one at a time)

Five core tasks, chosen from VALIDATION_PLAN §3 to cover a daily practice session:

| # | Task as you say it | Success | Watch for |
|---|---|---|---|
| T1 | "Add this text to the app, in the language and accent you are learning." | Text saved; practice screen open with the right language | Finds Paste/Import; understands the language and accent choice; notices voice warnings |
| T2 | "Practise the first three sentences by listening and repeating each one." | Three sentences completed in Repeat mode | Understands the countdown; knows when to speak; finds +5 s or Pause if the pause is too short |
| T3 | "Now practise the same sentences by speaking along with the voice." | Shadow mode used on at least three sentences | Finds the mode switch; understands the difference from Repeat |
| T4 | "Record yourself saying one sentence, then compare your recording with the voice." | Recording made and played back with the model | Microphone permission prompt; finding "My recording" / "Both" |
| T5 | "Mark one sentence as difficult, close the app, open it again, and find that sentence for tomorrow's practice." | The item is found in Review, and practice resumes where they left off | Resume ("Continue practice"); the Review screen |

Optional if time allows:
- "Make the pause after each sentence longer."
- "Find how much you practised today."

## 6. After-task question (after each task)

> "How easy or difficult was this task?" 1 = very difficult … 7 = very easy

## 7. SUS questionnaire (after all tasks)

**Check before use:**
- The wording below is the standard English SUS as widely reproduced (Brooke 1996). It has **not** been checked against the original chapter (docs/REFERENCE_ACQUISITION.md #12). Confirm the items and scoring before using the results for anything beyond informal feedback.
- "System" may be read as "app".

Answer each statement: 1 = strongly disagree … 5 = strongly agree.

1. I think that I would like to use this system frequently.
2. I found the system unnecessarily complex.
3. I thought the system was easy to use.
4. I think that I would need the support of a technical person to be able to use this system.
5. I found the various functions in this system were well integrated.
6. I thought there was too much inconsistency in this system.
7. I would imagine that most people would learn to use this system very quickly.
8. I found the system very cumbersome to use.
9. I felt very confident using the system.
10. I needed to learn a lot of things before I could get going with this system.

**Scoring** (as described in VALIDATION_PLAN §3; confirm against Brooke 1996):
1. For odd items, subtract 1 from the response.
2. For even items, subtract the response from 5.
3. Add the ten values and multiply by 2.5, giving 0–100.

With 3–5 people, report each person's score and the range only. Do not report averages as a benchmark.

## 8. Observation sheet (one per participant)

| Code | Device / OS / browser | Language studied | Date |
|---|---|---|---|
| P_ | | | |

| Task | Result (success / partial / failure) | Time (approx.) | Ease 1–7 | What happened: wrong paths, hesitations, quotes |
|---|---|---|---|---|
| T1 | | | | |
| T2 | | | | |
| T3 | | | | |
| T4 | | | | |
| T5 | | | | |

| SUS item | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Score |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Response | | | | | | | | | | | |

Problems seen (severity: **A** blocks the task, **B** causes delay or error, **C** cosmetic):

| # | Where | What happened | Severity |
|---|---|---|---|
| | | | |

## 9. Debrief questions

1. What was the most confusing moment?
2. Was the pause after each sentence too short, too long or about right? Did you notice how to change it?
3. Would you use this for daily practice? What would stop you?
4. Was anything missing that you expected to find?
5. How did the voice sound in your language (natural, acceptable, poor)?
6. Anything else?

## 10. Handling the notes

- Notes use codes only. Keep the consent sheets separately.
- Put problems into the issue list, with codes, not names.
- Delete the notes when the fixes are done.
- Do not quote participants publicly without separate permission.
