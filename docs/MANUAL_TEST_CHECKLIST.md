# Manual test checklist

Automated tests use a simulated speech engine and Chrome's fake microphone. They cannot judge:
- real voices;
- real microphones;
- autoplay rules;
- screen locking;
- installation;
- the behaviour of Safari, Firefox, iOS and Android.

This checklist covers those.

> **Use the interactive workbook for actual test sessions:** `testing/imitatio-test-workbook.html`. Open it in any browser on your computer. It contains these checks and more (67 tests ordered by priority, P0 = release-blocking, plus a 10-minute smoke test, a suggested order per device and a short guide for non-technical testers), with platform-specific instructions for macOS, iOS, iPadOS, Android and Windows. It records, per device profile: actual behaviour, Pass / Fail / Not tested, severity and comments. It exports CSV and JSON, and merges results from several devices. Test texts in every language are in `demo/texts/`.
>
> This page stays as a readable summary. Record final results in [VALIDATION_REPORT.md](VALIDATION_REPORT.md) §3 (or attach the workbook's CSV export) with the date, device, OS version and browser version.

**Result codes:** ✅ as expected · ⚠️ works with a problem (describe it) · ❌ fails · — not applicable.

## 0. Preparation

1. Use the build under test: either the deployed address (after approval) or `npm run build && npm run preview -- --host` on the same network. Microphone access and installation need **HTTPS or localhost**, so use the deployed HTTPS address on phones.
2. Note the device, OS version, browser and browser version.
3. Start with a clean state (Settings → *Delete all data…*), or use a private window for the first run.
4. Have headphones and a quiet room ready.
5. Prepare test material:
   - a short text in each language you can judge;
   - a PDF and an EPUB you actually study with;
   - a short MP3 or M4A of a human speaker (30–60 s).

## 1. Opening, installation and updates

| # | Step | Expected |
|---|---|---|
| 1.1 | Open the app address. | Home screen appears within a few seconds; a short introduction card explains the modes. |
| 1.2 | Install: Chrome/Edge via the address-bar install icon; iOS Safari via Share → *Add to Home Screen*; macOS Safari via File → *Add to Dock*. | App opens in its own window with the Imitatio icon. |
| 1.3 | Open the installed app with the network off (airplane mode). | App opens; Library, Review, Progress, Settings and About work. |
| 1.4 | (After a new version is deployed) Open the installed app while online. | A banner offers *Update*; practice is not interrupted until you press it. |

## 2. Voices and speech

| # | Step | Expected |
|---|---|---|
| 2.1 | Settings → Voices: check each language you need. | Each language shows "available", "online voices only", "only a different regional accent" or "no voice installed". |
| 2.2 | Preview a voice per language. | You hear the right language. Note quality (robotic or natural). |
| 2.3 | Import a text in **pt-PT** (or another variant) on a device that only has the other variant (pt-BR). | The voice is labelled "different regional accent". No voice from another language is used. |
| 2.4 | Choose a voice labelled "online" (if any), then turn the network off and play. | Record what happens. Acceptable: a clear error message. Not acceptable: silence with no message, or a voice in another language. |
| 2.5 | Latin document. | The Italian approximation is labelled. |
| 2.6 | Speeds 0.7×, 1.0× and 1.3×. | Audible differences. Note any voice that ignores the rate. |
| 2.7 | Long sentence (over 220 characters) in Listen mode. | Read completely, without being cut off after about 15 s. |

## 3. Practice timing (Repeat mode)

| # | Step | Expected |
|---|---|---|
| 3.1 | Press play on a sample text in Repeat mode. | Speech starts on the **first tap**, with no silent failure. |
| 3.2 | Watch the countdown. | It starts right after the sentence ends (a delay under about 0.5 s is normal on some engines). |
| 3.3 | Compare a short and a long sentence. | The pause is proportional to the sentence length. |
| 3.4 | Press **+5 s** (or the `+` key) during a turn. | The countdown grows by 5 s. |
| 3.5 | Pause during the countdown, wait 10 s, resume. | The remaining time continues; the audio is not replayed. |
| 3.6 | Pause during speech, resume. | That sentence restarts. |
| 3.7 | Pause during a turn, then press **Continue**. | Moves to the next segment and resumes. |
| 3.8 | Switch Repeat → Shadow → Listen while it plays. | Never two voices at once. |
| 3.9 | Turn automatic progression off. | Stops after each segment until you continue. |

## 4. Shadowing

| # | Step | Expected |
|---|---|---|
| 4.1 | Shadow mode, with headphones. | Get-ready countdown, then the voice; the instructions say to speak along. |
| 4.2 | Shadow mode with recording on, without headphones. | The recording contains the model voice too (a known limitation); the app recommends headphones. |

## 5. Microphone and recording

| # | Step | Expected |
|---|---|---|
| 5.1 | Turn recording on for the first time. | The browser asks for microphone permission. The microphone is not opened before that. |
| 5.2 | Deny permission. | A clear message; recording stays off. |
| 5.3 | Allow, then practise in Repeat mode with recording. | A red recording indicator appears during your turn. The OS microphone indicator (orange dot on iOS/macOS, green on Android) turns **off** when you pause or stop. |
| 5.4 | **Model**, **Mine**, **Both**. | Plays the model, your recording, and both in sequence. Volume is acceptable. |
| 5.5 | **Record attempt**, then delete. | New take replaces the old one; deletion removes it. |
| 5.6 | Guided routine, step 6. | Records the whole passage; stopping releases the microphone. |
| 5.7 | Revoke permission in browser settings, then try again. | Clear message, no crash. |

## 6. Guided routine, review and reflection

| # | Step | Expected |
|---|---|---|
| 6.1 | Practice → Guided → Beginner → Start. | Step 1 hides the text; steps advance with *Next*. Each step can be skipped. |
| 6.2 | Complete all steps. | "Routine complete." Marked segments appear in Review. |
| 6.3 | Review → All → *Review today* → *Practise 1 due* → rate. | Plays only due segments; rating moves on; next due date shown in Review. |
| 6.4 | Settings → ask how it felt (on); finish a session. | Optional reflection form; Skip works; saved answers appear on Progress. |
| 6.5 | Change the device time zone or wait past midnight. | Due dates follow local calendar days. |

## 7. Imported audio

| # | Step | Expected |
|---|---|---|
| 7.1 | Import an MP3/M4A of a human speaker. | Audio editor opens with the duration shown. |
| 7.2 | Play, and press *Split here* at phrase ends; add transcripts. | Segments are listed; each can be played and adjusted. |
| 7.3 | Save and practise in Repeat and Shadow. | Plays exactly the chosen interval; countdown follows. |
| 7.4 | iOS: press play once after opening. | Plays on the first tap (gesture unlock). |
| 7.5 | Lock the screen during audio practice. | Note the behaviour (expected: playback stops on iOS). |

## 8. Import and languages

| # | Step | Expected |
|---|---|---|
| 8.1 | Import your PDF and EPUB. | Text order is correct; clean-up options help; nothing is uploaded (check with the network off). |
| 8.2 | Paste texts with French guillemets « », German „quotes“, Spanish ¿¡ and dialogue dashes. | Sentences are split sensibly. |
| 8.3 | Scanned PDF. | Message: no text layer. |

## 9. Background, lock screen and long sessions

| # | Step | Expected |
|---|---|---|
| 9.1 | Switch to another app or tab during practice. | Repeat and Shadow practice pauses (setting "Pause Repeat and Shadow practice when Imitatio goes to the background", on by default). Listen mode keeps going if the browser allows. |
| 9.2 | Lock the screen (iOS) during synthetic speech. | Speech stops (known limitation); resume works afterwards. |
| 9.3 | Practise for 20–30 minutes. | No slowdown and no stuck states; Progress shows the session. |

## 10. Data, privacy and accessibility

| # | Step | Expected |
|---|---|---|
| 10.1 | Desktop: open developer tools → Network, and practise with a local voice. | No requests other than loading the app's own files. |
| 10.2 | Export backup without audio → Delete all data → Restore. | Documents, progress, marks, sessions and settings return. Recordings and imported audio do not (stated next to the button). |
| 10.2b | Export complete backup → Delete all data → Restore the .zip. | Everything returns, including recordings and imported audio, which play. |
| 10.2c | On a device with a 0.1 library, open 0.2. | A one-time screen offers a backup before the update. |
| 10.2d | Preview build only: check the brown banner and the installed name "Imitatio Test". | The preview's data does not appear in the public app. |
| 10.3 | Progress → export CSV and JSON; open them. | No titles or texts; columns as in DATA_DICTIONARY.md. |
| 10.4 | VoiceOver (iOS/macOS), TalkBack (Android) or NVDA (Windows): run a Repeat session. | Buttons are named; "Your turn. N seconds." is announced once per turn, not every second. |
| 10.5 | Keyboard only (desktop): Tab from the page top. | "Skip to content" appears; Space plays or pauses; arrows move; `+` adds time. |
| 10.6 | Text size at maximum; dark and sepia themes. | Readable; no overlap. |

## Device matrix

| Device / browser | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Mac + Safari | | | | | | | | | | | |
| Mac + Chrome | | | | | | | | | | | |
| Mac + Firefox | | | | | | | | | | | |
| Windows + Edge | | | | | | | | | | | |
| iPhone + Safari (installed) | | | | | | | | | | | |
| iPad + Safari | | | | | | | | | | | |
| Android + Chrome (installed) | | | | | | | | | | | |
