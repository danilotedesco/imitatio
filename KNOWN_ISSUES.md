# Known issues and limitations

## Speech and audio (device voices, Web Speech API)

- **Voice quality depends on the device.** Apple "Premium/Enhanced", Windows/Edge "Natural" and Android Google voices sound good; default or "Compact" voices sound robotic. Linux and some Chromium builds may have no voices at all. Settings → Voices explains how to install better voices.
- **No natural Latin voice exists.** Latin uses an Italian voice as an approximation (close to ecclesiastical pronunciation) and the app says so. Classical Latin via eSpeak is planned (decision D5).
- **Online voices.** Some browser voices (Edge "Natural … Online", Chrome "Google …") are cloud voices from the browser vendor: they need a connection and the text is sent to that vendor. The voice picker marks them "online".
- **No audio download (MP3) yet.** System speech produces sound but no file. Download arrives with the local neural engine (Phase 2).
- **Background / lock-screen playback is limited.** iOS stops system speech when the screen locks. The app keeps the screen awake while practising (Screen Wake Lock, Safari ≥ 16.4) and exposes play/pause/next on the lock screen where the browser supports Media Session, but true background audio needs generated audio (Phase 2) or a native wrapper (Phase 4).
- **Pausing during playback restarts that segment's audio on resume** (speech engines cannot reliably resume mid-utterance). Countdowns resume exactly.
- **Shadowing "delay" is a get-ready countdown**, not delayed playback of the voice. True delayed shadowing needs generated audio (Phase 2).
- **Timers in background tabs** can be slowed by the browser (to ~1 s granularity). Keep Imitatio in the foreground while practising.
- **Speaking rate** limits vary per voice; some voices ignore rates below 0.7 or above 1.3.
- The countdown starts when the engine reports the end of speech; on some engines this event fires a fraction of a second late.

## Import

- **Scanned PDFs** (images without a text layer) are not read; OCR is not implemented. The app reports how many pages had no text.
- **PDF layout:** multi-column papers, footnotes and tables may come out in an imperfect order. Use the review step to edit. Headings in PDFs are not detected as chapters.
- **Password-protected PDFs** and **DRM-protected EPUBs** cannot be read.
- **Word .doc** (old binary format) is not supported; save as .docx.
- **Audio file import (MP3/WAV/M4A)** and transcription are not implemented yet (Phase 2/3).
- Language detection is a simple stop-word guess; always check the selected language.

## Recording

- Only the latest take per segment is kept.
- Recording while the voice plays (shadowing) picks up the voice from the speakers unless you use headphones.
- Recordings are not included in backups.
- Safari records in MP4/AAC, Chrome/Firefox in WebM/Opus; a recording made in one browser may not play in another if storage is ever shared.

## Storage

- Data lives in this browser on this device. Different browsers (or a private window) do not share data, and there is no sync between devices yet.
- Browsers may clear site data under storage pressure; Safari may clear data of sites not used for weeks unless the app is installed to the home screen. The app requests persistent storage; export a backup regularly (Settings → Your data).

## Not implemented yet (by design, see ROADMAP.md)

Dictation mode, intensive loop mode, bookmarks, difficult sentences, vocabulary notes, word-level highlighting, speech recognition, pronunciation analysis, sync, native apps. There are no buttons for these features in the app.

## Testing gaps

- Automated tests use a simulated speech engine (deterministic timing) and Chrome's fake microphone. Real voices, real microphones, iOS Safari, Android Chrome, Firefox and Windows have not been tested by me yet; see TESTING.md for the manual checklist.
