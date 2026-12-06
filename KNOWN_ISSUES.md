# Known issues and limitations

## Speech and audio (device voices, Web Speech API)

- **Voice quality depends on the device.** Apple "Premium/Enhanced", Windows/Edge "Natural" and Android Google voices sound good; default or "Compact" voices sound robotic. Linux and some Chromium builds may have no voices at all. Settings → Voices explains how to install better voices.
- **No natural Latin voice exists.** Latin uses an Italian voice as an approximation (close to ecclesiastical pronunciation) and the app says so. Classical Latin via eSpeak is planned (decision D5).
- **Online voices.** Some browser voices (Edge "Natural … Online", Chrome "Google …") are cloud voices from the browser vendor: they need a connection and the text is sent to that vendor. Imitatio relies on the browser's `localService` flag to label them "online"; it cannot verify the flag or what the vendor does with the text.
- **Regional accents.** If no voice exists for the chosen accent (e.g. pt-PT), a voice of the same language with another accent is offered and labelled; another language is never substituted.
- **Slowed synthetic speech** may sound less natural than slow human speech, and some voices ignore rates outside about 0.7–1.3.
- **No audio download (MP3) yet.** System speech produces sound but no file. Download arrives with the local neural engine (Phase 2).
- **Background / lock-screen playback is limited.** iOS stops system speech when the screen locks. The app keeps the screen awake while practising (Screen Wake Lock, Safari ≥ 16.4) and exposes play/pause/next on the lock screen where the browser supports Media Session, but true background audio needs generated audio (Phase 2) or a native wrapper (Phase 4).
- **Pausing during playback restarts that segment's audio on resume** (speech engines cannot reliably resume mid-utterance). Countdowns resume exactly.
- **Shadowing "delay" is a get-ready countdown**, not delayed playback of the voice. True delayed shadowing needs generated audio (Phase 2).
- **Timers in background tabs** can be slowed by the browser (to ~1 s granularity). Repeat and Shadow practice pauses automatically when Imitatio goes to the background (setting, on by default).
- **No word-level highlighting**: the speech `boundary` event is not reliably available across browsers.
- **Speaking rate** limits vary per voice; some voices ignore rates below 0.7 or above 1.3.
- The countdown starts when the engine reports the end of speech; on some engines this event fires a fraction of a second late.

## Import

- **Scanned PDFs** (images without a text layer) are not read; OCR is not implemented. The app reports how many pages had no text.
- **PDF layout:** multi-column papers, footnotes and tables may come out in an imperfect order. Use the review step to edit. Headings in PDFs are not detected as chapters.
- **Password-protected PDFs** and **DRM-protected EPUBs** cannot be read.
- **Word .doc** (old binary format) is not supported; save as .docx.
- **Imported audio** (MP3, M4A, WAV, OGG, Opus, WebM, FLAC, as supported by the browser; up to 300 MB per file) must be split by hand; there is no automatic transcription or text–audio alignment. Imported audio is **not included in backups**; after restoring on another device, audio documents need their file imported again.
- **Citation removal** (opt-in, previewed) can also remove a parenthesis that looks like a citation, e.g. "(Paris, 2020)". Check the preview.
- **Abbreviations at a sentence end** (e.g. "at 5 p.m. Then …") do not split; the two sentences are practised as one segment.
- **One language per document.** Mixed-language texts are read with one voice.
- Language detection is a simple stop-word guess; always check the selected language.

## Recording

- Only the latest take per segment is kept.
- Recording while the voice plays (shadowing) picks up the voice from the speakers unless you use headphones.
- There is no automatic comparison or score: listening back is the learner's own judgement.
- Recordings are not included in backups.
- Safari records in MP4/AAC, Chrome/Firefox in WebM/Opus; a recording made in one browser may not play in another if storage is ever shared.

## Storage

- Data lives in this browser on this device. Different browsers (or a private window) do not share data, and there is no sync between devices yet.
- Browsers may clear site data under storage pressure; Safari may clear data of sites not used for weeks unless the app is installed to the home screen. The app requests persistent storage; export a backup regularly (Settings → Your data).

## Not implemented yet (by design, see ROADMAP.md)

Dictation mode, bookmarks, vocabulary notes, word-level highlighting, speech recognition, automatic alignment, pitch/rhythm visualisation, pronunciation analysis or feedback, sync, native apps. There are no buttons for these features in the app. (Difficult-segment review, a guided routine and audio import were added in 0.2.0.)

## Evidence and validation

- Imitatio's educational effectiveness has **not** been studied. Its methods have research support with limitations (docs/SCIENTIFIC_FOUNDATIONS.md); defaults such as pause formula, presets and review intervals are design choices.
- No expert pedagogical review or usability evaluation has been carried out yet (docs/VALIDATION_PLAN.md).
- Literature verification is at metadata/abstract level; no full texts were available.

## Data upgrade

- Opening 0.2.0 upgrades the browser database to version 2 (new stores added; existing data kept). An older 0.1 build cannot open the upgraded database afterwards.

## Testing gaps

- Automated tests use a simulated speech engine (deterministic timing) and Chrome's fake microphone. Real voices, real microphones, iOS Safari, Android Chrome, Firefox, WebKit and Windows have not been tested yet; see docs/MANUAL_TEST_CHECKLIST.md.
- No screen-reader session has been run; accessibility is checked automatically only.
- Test coverage is not measured.
- `npm audit` reports 4 moderate findings in build-time dependencies (not shipped to users); the forced fix would be a breaking downgrade and was not applied.
- The production build warns about the pdf.js chunk (> 500 kB); it is loaded only when a PDF is imported.
