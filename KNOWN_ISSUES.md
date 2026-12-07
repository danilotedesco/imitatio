# Known issues and limitations

## Speech and audio (device voices, Web Speech API)

- **Voice quality depends on the device.** Apple "Premium/Enhanced", Windows/Edge "Natural" and Android Google voices sound good; default or "Compact" voices sound robotic. Linux and some Chromium builds may have no voices at all. Settings → Voices explains how to install better voices.
- **No Latin voice exists on most devices.** Latin is read by an Italian voice. This only approximates the Ecclesiastical (Italianate) pronunciation; it is **not** the Classical (restored) pronunciation taught in most courses, and vowel length and stress may be wrong. The app labels it this way. For Classical Latin, import a teacher's recording (decision D5 pending).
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

## Bilingual reading (v0.3)

- **Alignment is by sentence length and shared words**, not by meaning: an adaptation of Gale & Church (1993), see [docs/ALIGNMENT.md](docs/ALIGNMENT.md). On four constructed passages (French→English, French→Portuguese, Spanish→English, Italian→English, each with an omitted, a divided and two combined sentences) 5–7 of 8–9 practice sentences showed exactly the right translation (constructed examples, not an accuracy estimate); every wrong row was labelled "Approximate match". Free or abridged translations and texts whose paragraphs differ in number will do worse.
- **Omitted or added sentences are almost never detected automatically.** The omitted sentence is merged into a neighbouring row, which is labelled approximate. Correct it in Check alignment.
- **Plausible one-to-one rows are not labelled** and can still be wrong. Only rows saved in Check alignment are marked as checked.
- **Phrases are not aligned.** In Phrases, the translation of the whole sentence is shown (labelled); in Paragraphs, the translation of all its sentences.
- **Other writing systems:** translations in Chinese, Japanese, Korean, Arabic, Persian, Urdu, Hebrew, Hindi and other scripts without capital letters are split at their sentence marks; Arabic, Persian, Urdu and Hebrew are shown right to left. Thai and Lao usually have no sentence marks: choose "Each line of the translation is one sentence" (suggested automatically for Thai). Alignment quality for these scripts has been checked only on the examples in the tests.
- **Corrections after an edit:** corrections made in 0.3 are carried over where the sentences are unchanged, and the rows around the edit are aligned again and marked to check. A correction saved with a 0.3 preview build before sentence ids were stored cannot be carried over; it is kept and applies again if the edit is undone.
- **Audio documents** (imported recordings) cannot have a translation yet; their segments have no text positions.
- **CSV prompt/response lists** keep their own prompts; the translation field is not offered for them.
- **Very long texts without chapters or paragraph anchors** (thousands of sentences) take one to a few seconds to align when the practice page opens.
- **Damaged translations in a backup file** are left out when restoring, and the restore message says how many; the documents themselves are restored.
- **Editing the practice text in Imitatio 0.2** (after restoring a 0.3 backup there) keeps the translation, but 0.2 neither shows nor updates it.

## Import

- **Scanned PDFs** (images without a text layer) are not read; OCR is not implemented. The app reports how many pages had no text.
- **PDF layout:** multi-column papers, footnotes and tables may come out in an imperfect order. Use the review step to edit. Headings in PDFs are not detected as chapters.
- **Password-protected PDFs** and **DRM-protected EPUBs** cannot be read.
- **Word .doc** (old binary format) is not supported; save as .docx.
- **Imported audio** (MP3, M4A, WAV, OGG, Opus, WebM, FLAC, as supported by the browser; up to 300 MB per file) must be split by hand; there is no automatic transcription or text–audio alignment. Imported audio is included only in the **complete backup** (.zip); the backup without audio leaves it out.
- **Citation removal** (opt-in, previewed) can also remove a parenthesis that looks like a citation, e.g. "(Paris, 2020)". Check the preview.
- **Abbreviations at a sentence end.** After "a.m.", "p.m.", "etc.", "ecc." and "usw.", a capitalised word starts a new segment, so a proper noun right after them ("at 9 a.m. Monday") is split off. Other abbreviations at the very end of a sentence (for example "… Smith & Co. The …") do not split, and the two sentences are practised as one segment. Two sentences inside one quotation are split into two segments.
- **One language per document.** Mixed-language texts are read with one voice.
- Language detection is a simple stop-word guess; always check the selected language.

## Recording

- Only the latest take per segment is kept.
- Recording while the voice plays (shadowing) picks up the voice from the speakers unless you use headphones.
- There is no automatic comparison or score: listening back is the learner's own judgement.
- Recordings are included only in the **complete backup** (.zip). That file contains your voice: keep it private.
- Safari records in MP4/AAC, Chrome/Firefox in WebM/Opus; a recording made in one browser may not play in another if storage is ever shared.

## Storage

- **Private browsing:** Safari's private windows cannot store audio. Imported audio fails with a message, and a recording made during practice can be played until you leave the page but is not saved (the app says so). Texts and progress work, but a private window's data disappears when it is closed.
- Data lives in this browser on this device. Different browsers (or a private window) do not share data, and there is no sync between devices yet.
- Browsers may clear site data under storage pressure; Safari may clear data of sites not used for weeks unless the app is installed to the home screen. The app requests persistent storage; export a backup regularly (Settings → Backups).

## Not implemented yet (by design, see ROADMAP.md)

Dictation mode, bookmarks, vocabulary notes, word-level highlighting, speech recognition, automatic alignment, pitch/rhythm visualisation, pronunciation analysis or feedback, sync, native apps. There are no buttons for these features in the app. (Difficult-segment review, a guided routine and audio import were added in 0.2.0.)

## Evidence and validation

- Imitatio's educational effectiveness has **not** been studied. Its methods have research support with limitations (docs/SCIENTIFIC_FOUNDATIONS.md); defaults such as pause formula, presets and review intervals are design choices.
- No expert pedagogical review or usability evaluation has been carried out yet (docs/VALIDATION_PLAN.md).
- Literature verification: 5 of 18 references checked against full texts or author versions; the others at metadata or abstract level (docs/REFERENCE_ACQUISITION.md).

## Data upgrade

- Opening 0.2.0 upgrades the browser database to version 2 (new stores added; existing data kept; tested in Chrome with real 0.1 data).
- If Imitatio 0.1 is still open in another tab or window, the upgrade waits and the app says so; it completes when that tab is closed.
- An installed 0.1 keeps running 0.1 until all its windows are closed once; the next start runs 0.2.
- **Before the upgrade**, a one-time screen offers a backup (with or without recordings). That backup restores in 0.1 (tested in Chrome: testing/upgrade/run.sh).
- **No rollback of the database:** a 0.1 build cannot open the upgraded database ("Your library could not be opened"). The way back is the backup above, restored into an empty 0.1. Problems after release must be fixed with a new version.
- Which version restores which file: 0.1 accepts a backup without audio of any version but restores only what 0.1 knows (texts, positions, statistics); review marks, sessions and settings added in 0.2 are ignored; 0.2 restores backups of versions 1–3 and complete backups (format 1). Complete backups need 0.2 or later.
- A complete backup made from a large library needs about the library's audio size in free memory and storage while it is built; very large libraries (hundreds of MB of audio) were not tested on phones.

## Testing gaps

- **No physical-device testing yet.** Real voices, real microphones, the OS microphone indicator, installation, screen lock and interruptions are covered only by the manual workbook (`testing/imitatio-test-workbook.html`).
- Automated browser tests use a simulated speech engine and a fake or synthetic microphone. The suite also runs in Firefox 131 and 159 and WebKit 18.0 builds for macOS (including an iPhone-sized emulation and a private context). That is **not** Safari on an iPhone or iPad: permission prompts, real microphones and the newest WebKit are not covered, and offline in WebKit is tested only in an ephemeral context because the WebKit build's persistent profile drops Cache Storage writes (docs/VALIDATION_REPORT.md §00.2).
- **Unresolved: intermittent unit failure.** One run (right after a full e2e run) showed one failed test out of 178; its name was not captured. It was not reproduced in 15 runs under heavy CPU load or 20 runs in shuffled order. The most likely candidate (a fixed 20 ms wait in a storage test) was made condition-based, but this is not proof of a fix. Every unit failure is now logged with name, stack, seed and environment to `test-logs/unit-failures.jsonl` (docs/VALIDATION_REPORT.md §00.3).
- No screen-reader session has been run; accessibility is checked automatically only.
- Unit coverage is measured (`npm run test:coverage`): about 41% of statements overall, 93% in `src/core` and 83% in `src/storage`; the speech wrappers in `src/audio` are covered only by end-to-end tests with simulated speech. Screens are covered by the end-to-end tests, which coverage does not count.
- `npm audit` reports 4 moderate findings in build-time dependencies (not shipped to users); the forced fix would be a breaking downgrade and was not applied.
- The production build warns about the pdf.js chunk (> 500 kB); it is loaded only when a PDF is imported.

## Accessibility notes

- In Safari, Tab moves only between form fields unless "Press Tab to highlight each item" is turned on (Safari → Settings → Advanced); Option+Tab reaches links such as "Skip to content". This is Safari's default behaviour.
