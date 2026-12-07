/*
 * Imitatio 0.3.0 — manual test catalogue.
 * Loaded by imitatio-test-workbook.html. Plain data; edit freely.
 *
 * priority: P0 = release-blocking for an experimental public release
 *           P1 = important; a failure becomes a documented known issue or a fix before release
 *           P2 = extended; useful evidence, not blocking
 * platforms: any of 'macOS', 'iOS', 'iPadOS', 'Android', 'Windows' ('All' = every platform)
 * notes: platform-specific instructions, keyed by platform
 */
window.IMITATIO_TESTS = [
  // ---------------------------------------------------------------- setup
  {
    id: 'S-01', priority: 'P0', area: 'Setup', feature: 'Record the test environment',
    platforms: ['All'],
    steps: [
      'Create a device profile at the top of this workbook (device model, OS and version, browser and version, browser tab or installed app).',
      'Open Imitatio → Settings, scroll to "About" and note the version shown ("Imitatio 0.3.0").',
      'Settings → Your data: note whether it says "Storage is protected from automatic clean-up."',
    ],
    expected: 'Version 0.3.0 is shown. Profile saved.',
    notes: {
      iOS: 'iOS version: Settings → General → About. Safari\'s version is the iOS version.',
      iPadOS: 'iPadOS version: Settings → General → About.',
      Android: 'Android version: Settings → About phone. Chrome version: Chrome ⋮ → Settings → About Chrome.',
      macOS: 'macOS version:  → About This Mac. Browser version: browser menu → About.',
      Windows: 'Windows version: Settings → System → About (or run "winver"). Browser: ⋯ → Settings → About.',
    },
  },

  // ---------------------------------------------------------------- installation and offline
  {
    id: 'I-01', priority: 'P0', area: 'Installation and offline', feature: 'First opening',
    platforms: ['All'],
    steps: ['Open the test address in a private window (or after clearing site data).', 'Wait for the Home screen.'],
    expected: 'Home appears within a few seconds with the introduction card. No error message, no blank screen.',
  },
  {
    id: 'I-02', priority: 'P0', area: 'Installation and offline', feature: 'Install as an app',
    platforms: ['All'],
    steps: ['Install Imitatio using the platform instructions below.', 'Close the browser completely.', 'Open Imitatio from its icon.'],
    expected: 'It opens in its own window (no browser address bar) with the Imitatio icon and name.',
    notes: {
      iOS: 'Safari → Share → Add to Home Screen (on recent iOS, keep "Open as Web App" on) → Add. Other iOS browsers may also offer this; Safari is the reference.',
      iPadOS: 'Safari → Share → Add to Home Screen → Add.',
      Android: 'Chrome ⋮ → Install app (or Add to Home screen → Install).',
      macOS: 'Safari 17 or later: File → Add to Dock. Chrome: install icon at the right of the address bar, or ⋮ → Cast, save and share → Install page as app. Edge: ⋯ → Apps → Install this site as an app.',
      Windows: 'Edge: ⋯ → Apps → Install this site as an app. Chrome: install icon in the address bar.',
    },
  },
  {
    id: 'I-03', priority: 'P0', area: 'Installation and offline', feature: 'Works offline',
    platforms: ['All'],
    steps: [
      'Open the installed app once while online and wait 10 seconds (it stores its files).',
      'Close it. Turn on airplane mode (or disconnect Wi-Fi and cable).',
      'Open the installed app. Visit Home, My Library, Review, Progress, Settings and "Learning methods and scientific foundations".',
      'Practise a document in Repeat mode with a voice NOT labelled "online".',
    ],
    expected: 'Every screen opens. Practice with a local voice works offline. Nothing asks for a connection.',
    notes: {
      iOS: 'Airplane mode: Control Centre → aeroplane icon. Make sure Wi-Fi is also off.',
      Android: 'Quick settings → Airplane mode.',
      macOS: 'Turn Wi-Fi off in the menu bar (and unplug Ethernet).',
      Windows: 'Action centre → Airplane mode, or disconnect Wi-Fi.',
    },
  },
  {
    id: 'I-04', priority: 'P1', area: 'Installation and offline', feature: 'Update prompt does not interrupt practice',
    platforms: ['All'],
    steps: [
      'Needs two builds: open the installed app (build A) and start practising.',
      'Deploy or serve a newer build B at the same address.',
      'Keep practising for a minute, then reload or reopen the app.',
    ],
    expected: 'A banner says a new version is ready, with Reload and Later. Practice is never interrupted by an automatic reload. Reload applies the update; data is unchanged.',
  },
  {
    id: 'I-05', priority: 'P2', area: 'Installation and offline', feature: 'Uninstall and reinstall',
    platforms: ['All'],
    steps: ['Export a backup first (Settings → Your data → Export backup).', 'Uninstall the app (remove the icon).', 'Reinstall and open it.'],
    expected: 'Record whether data survived. On iOS, removing a Home Screen app removes its data; restore from the backup.',
  },

  // ---------------------------------------------------------------- data preservation
  {
    id: 'I-06', priority: 'P0', area: 'Installation and offline', feature: 'Preview build is clearly separate (preview only)',
    platforms: ['All'],
    steps: [
      'Open the preview address. Check the brown banner "Preview build for testing…".',
      'Install it (Add to Home Screen / Install app). Check the name on the home screen ("Imitatio Test").',
      'If the public Imitatio is also installed or used on this device, open it and check that the preview\'s texts do not appear there, and vice versa.',
    ],
    expected: 'The banner shows only in the preview. The two apps have separate names and separate libraries.',
  },
  {
    id: 'D-01', priority: 'P0', area: 'Data preservation', feature: 'Data survives closing and restarting',
    platforms: ['All'],
    steps: [
      'Import demo/texts/en-US.md (or paste it). Practise 3 sentences. Mark one sentence "Needs practice".',
      'Close the browser or app completely (swipe it away on phones).',
      'Restart the device. Open Imitatio again.',
    ],
    expected: 'The document, the reading position, the mark (in Review) and the session (in Progress) are all still there.',
  },
  {
    id: 'D-02', priority: 'P0', area: 'Data preservation', feature: 'Backup without audio: delete everything, restore',
    platforms: ['All'],
    steps: [
      'With some documents, marks and sessions: Settings → Backups → Export backup without audio. Note where the file (.json) is saved.',
      'Settings → Delete all data… → Delete everything. Check that the Library is empty.',
      'Settings → Restore backup → choose the file.',
    ],
    expected: 'A message says how many texts, marks and sessions were restored. Documents, reading positions, marked segments, session history and settings (theme, pause) return. Recordings and imported audio do NOT return from this file (stated on screen next to the button).',
    notes: {
      iOS: 'The backup is saved through the Share/Download sheet; save it to Files. Restore by picking it from Files.',
      Android: 'The file goes to Downloads.',
    },
  },
  {
    id: 'D-08', priority: 'P0', area: 'Data preservation', feature: 'Complete backup with recordings and imported audio',
    platforms: ['All'],
    steps: [
      'Have at least one text with two or three recordings and one imported audio text.',
      'Settings → Backups: read the line describing the complete backup (number of audio files, approximate size, privacy note).',
      'Export complete backup. Note the file size (.zip) and how long it took.',
      'Delete all data, then Restore backup → choose the .zip file.',
      'Play a recording ("My recording") and the imported audio.',
    ],
    expected: 'Export finishes with a message giving counts and size. After restore, the texts, marks, recordings and imported audio all return and play. If the device lacks space, a clear message says so and nothing is changed.',
    notes: {
      iOS: 'Save the .zip to Files. Note whether Safari renames it.',
      Android: 'The file goes to Downloads.',
    },
  },
  {
    id: 'D-09', priority: 'P1', area: 'Data preservation', feature: 'Private / incognito window',
    platforms: ['All'],
    steps: [
      'Open Imitatio in a private window (Safari: Private; Chrome: Incognito).',
      'Paste a short text and practise. Try importing an audio file. Try recording.',
    ],
    expected: 'Text practice works. If audio cannot be stored, a plain message says private browsing does not allow it and suggests a normal window. No technical error text. Everything disappears when the private window closes (expected).',
  },
  {
    id: 'D-03', priority: 'P0', area: 'Data preservation', feature: 'Upgrade from version 0.1: backup offered first (the public site still serves 0.1)',
    platforms: ['All'],
    steps: [
      'Only possible where a 0.1 library exists at the same address (the public site, or the preview served first with 0.1: docs/PREVIEW.md §4).',
      'Open 0.3 at that address. A screen "Imitatio has been updated" should appear before the app.',
      'Choose "Save backup with N recordings" (or the backup without audio) and keep the file.',
      'Continue to Imitatio. Check My Library, reading positions, recordings and Progress.',
    ],
    expected: 'The screen appears once, before any change. The backup downloads. After Continue, all 0.1 documents, positions, recordings and statistics are present. The screen does not appear again. Note: after the upgrade, a 0.1 build can no longer open the library (stated on the screen); the backup is the way back.',
  },
  {
    id: 'D-04', priority: 'P1', area: 'Data preservation', feature: 'Move a backup to another device',
    platforms: ['All'],
    steps: ['Export a backup on device 1.', 'Transfer it (AirDrop, e-mail to yourself, cloud drive).', 'Restore on device 2.'],
    expected: 'Documents and progress appear on device 2. Nothing is merged incorrectly; restoring twice does not double statistics.',
  },
  {
    id: 'D-05', priority: 'P1', area: 'Data preservation', feature: 'Delete one document',
    platforms: ['All'],
    steps: ['Create two documents with recordings and marks.', 'Delete one from My Library.'],
    expected: 'Its recordings, marks and audio disappear (Review, Settings recording count). The other document is unchanged.',
  },
  {
    id: 'D-06', priority: 'P1', area: 'Data preservation', feature: 'Two tabs or windows',
    platforms: ['macOS', 'Windows', 'Android', 'iPadOS'],
    steps: ['Open Imitatio in two tabs.', 'Add a document in tab 1; reload tab 2.', 'Practise in tab 1 while tab 2 is open.'],
    expected: 'Tab 2 shows the new document after reload. No error, no lost data.',
  },
  {
    id: 'D-07', priority: 'P2', area: 'Data preservation', feature: 'Large imported audio',
    platforms: ['All'],
    steps: ['Import a long recording (50–100 MB, e.g. a podcast episode).'],
    expected: 'It is accepted and plays, or a clear message explains the limit. No crash. Note storage used (Settings → Your data).',
  },

  // ---------------------------------------------------------------- voices and accents
  {
    id: 'V-01', priority: 'P0', area: 'Voices and accents', feature: 'Voice inventory per language',
    platforms: ['All'],
    steps: ['Settings → Voices → open "Installed voices by language".', 'Copy the list into Actual behaviour.'],
    expected: 'Each language shows "available", "online voices only", "only a different regional accent" or "no voice installed". The list matches what the device really has.',
  },
  {
    id: 'V-02', priority: 'P0', area: 'Voices and accents', feature: 'Real voice quality in each language you can judge',
    platforms: ['All'],
    steps: [
      'For each language you can judge: Settings → Voices → choose it as default language → choose a voice → Preview.',
      'Then practise the "Short sentences" section of the matching demo/texts file in Listen mode.',
      'Rate naturalness 1 (robotic) to 5 (natural) and intelligibility 1–5 in Comments, per language and voice name.',
    ],
    expected: 'The voice speaks the correct language. Note any mispronunciations; they are voice-engine issues, not Imitatio errors, but they matter for learners.',
  },
  {
    id: 'V-03', priority: 'P0', area: 'Voices and accents', feature: 'Accent selection is respected',
    platforms: ['All'],
    steps: [
      'Import demo/texts/en-GB.md (language English (British)) and demo/texts/en-US.md (English (American)).',
      'In Practice, choose a British voice for en-GB and an American voice for en-US.',
      'Practise each; reload the app; practise each again.',
      'Repeat with pt-BR / pt-PT and es-ES / es-MX if voices are installed.',
    ],
    expected: 'Each document uses the voice chosen for its language variant, also after reloading. British and American texts are read with the chosen accents.',
  },
  {
    id: 'V-04', priority: 'P0', area: 'Voices and accents', feature: 'Missing accent is labelled, never another language',
    platforms: ['All'],
    steps: [
      'Pick a language variant this device lacks (often pt-PT when only pt-BR is installed, or es-ES vs es-MX).',
      'Import the matching demo text and press play.',
    ],
    expected: 'The voice is labelled as a different regional accent. A voice of another language is never used silently. If no voice of the language exists, a clear message says so.',
  },
  {
    id: 'V-05', priority: 'P0', area: 'Voices and accents', feature: 'Online voice without a connection',
    platforms: ['macOS', 'Windows', 'Android'],
    steps: [
      'Choose a voice labelled "online" (desktop Chrome "Google …" voices; Edge "… Online (Natural)" voices).',
      'Turn the network off. Press play in Repeat mode.',
    ],
    expected: 'A clear error message (for example "This voice needs an internet connection…"). Not acceptable: silence with the countdown running, or a voice in another language.',
  },
  {
    id: 'V-06', priority: 'P1', area: 'Voices and accents', feature: 'Installing a better voice',
    platforms: ['All'],
    steps: ['Install a new voice using the instructions below.', 'Restart the browser or app.', 'Settings → Voices: check it appears and can be chosen.'],
    expected: 'The new voice appears for its language and is used in practice.',
    notes: {
      iOS: 'Settings → Accessibility → Spoken Content → Voices → language → download an "Enhanced" or "Premium" voice.',
      iPadOS: 'Same as iPhone.',
      macOS: 'System Settings → Accessibility → Spoken Content → System Voice → Manage Voices (macOS 12: System Preferences → Accessibility → Spoken Content → System Voice → Customize).',
      Android: 'Settings → Accessibility → Text-to-speech output → engine settings → Install voice data (Samsung: General management → Text-to-speech).',
      Windows: 'Settings → Time & language → Speech → Add voices. Edge also lists online "Natural" voices (they need internet).',
    },
  },
  {
    id: 'V-07', priority: 'P1', area: 'Voices and accents', feature: 'Latin approximation',
    platforms: ['All'],
    steps: ['Import demo/texts/la.md as Latin. Press play.'],
    expected: 'An Italian voice reads it, and the app says this approximates Ecclesiastical pronunciation and is not Classical pronunciation.',
  },
  {
    id: 'V-08', priority: 'P1', area: 'Voices and accents', feature: 'Speech rate',
    platforms: ['All'],
    steps: ['Practise one sentence at 0.5×, 0.75×, 1.0×, 1.25× and 1.5×.'],
    expected: 'Each speed is audibly different. Note any voice that ignores the rate.',
  },
  {
    id: 'V-09', priority: 'P1', area: 'Voices and accents', feature: 'Long sentences are read completely',
    platforms: ['All'],
    steps: ['Practise the "Long sentences" section of a demo text in Listen mode.'],
    expected: 'Each long sentence is read to the end (not cut off after about 15 seconds), with at most a short break between chunks.',
  },
  {
    id: 'V-10', priority: 'P2', area: 'Voices and accents', feature: 'Numbers and abbreviations read aloud',
    platforms: ['All'],
    steps: ['Practise the "Numbers and abbreviations" section in each language you can judge.'],
    expected: 'Record how the voice reads dates, prices, times and abbreviations (Dr., Sr., z.B., c.-à-d.). Errors here come from the voice engine; note them for the known-issues list.',
  },

  // ---------------------------------------------------------------- text and segmentation
  {
    id: 'T-01', priority: 'P0', area: 'Text and segmentation', feature: 'Demo texts import and split correctly',
    platforms: ['All'],
    steps: [
      'My Library → Import file → choose each demo/texts/*.md file (or paste its contents).',
      'Check that the language is pre-selected correctly; correct it if needed; save.',
      'Open Practice at Sentence level and step through the "Numbers and abbreviations" and "Dialogue" sections with → .',
    ],
    expected: 'Sentences match demo/README.md: abbreviations such as Dr., Sr., M., z.B., c.-à-d., pág., n.º do not cause splits; dialogue lines with their speech tags stay together.',
  },
  {
    id: 'T-02', priority: 'P1', area: 'Text and segmentation', feature: 'Phrase / sentence / paragraph units',
    platforms: ['All'],
    steps: ['In Practice → settings → Units, switch between Phrases, Sentences and Paragraphs on a demo text.'],
    expected: 'Segments change size; the reading position stays near the same place; no empty segments.',
  },
  {
    id: 'T-03', priority: 'P1', area: 'Text and segmentation', feature: 'Your own PDF, EPUB and Word files',
    platforms: ['macOS', 'Windows', 'iOS', 'Android'],
    steps: ['Import a PDF, an EPUB and a .docx you really study with, with the network off.', 'Try the clean-up options.'],
    expected: 'Text order is correct; clean-up removes page numbers and headers; nothing needs the network.',
  },

  // ---------------------------------------------------------------- countdown and timing
  {
    id: 'C-01', priority: 'P0', area: 'Countdown and timing', feature: 'Speech starts on the first tap',
    platforms: ['All'],
    steps: ['Open a document fresh (after reopening the app). Press play once in Repeat mode.'],
    expected: 'Speech starts on the first tap. If the browser blocks it, a clear message appears (never silent waiting).',
    notes: { iOS: 'Most important on iPhone and iPad: test both in Safari and in the installed app.', iPadOS: 'Test both in Safari and in the installed app.' },
  },
  {
    id: 'C-02', priority: 'P0', area: 'Countdown and timing', feature: 'Countdown accuracy (fixed pause)',
    platforms: ['All'],
    steps: [
      'Practice settings → Your turn → Fixed number of seconds → Seconds 10. Plays per segment 1, automatic progression on.',
      'Use a stopwatch on another device. Start it when the countdown appears; stop it when the next sentence starts.',
      'Repeat 3 times. Write the three times in Actual behaviour.',
      'For better precision, make a screen recording with sound and measure in a video player.',
    ],
    expected: 'Each turn lasts 10 s ± 0.5 s, plus the voice\'s start-up delay (usually below 0.5 s). The countdown starts right after the sentence ends.',
  },
  {
    id: 'C-03', priority: 'P0', area: 'Countdown and timing', feature: 'Adaptive waiting time follows audio length',
    platforms: ['All'],
    steps: [
      'Practice settings → Your turn → Adaptive — based on audio length (defaults: Audio length × 1.5, Time to get started 0.5 s, Minimum 1.5 s, Maximum 20 s; the formula is shown under the fields).',
      'Play a short sentence (demo "Short sentences") and a long one (demo "Long sentences").',
      'For each: measure how long the voice speaks (stopwatch) and note the first number the countdown shows.',
      'Expected turn = 1.5 × audio + 0.5 s, kept between 1.5 s and 20 s. Example: 2 s of audio → 3.5 s; 16 s of audio → 20 s (maximum).',
    ],
    expected: 'The shown turn length is within about 1 s of the formula, longer sentences get longer turns, and no turn is shorter than 1.5 s or longer than 20 s.',
  },
  {
    id: 'C-04', priority: 'P1', area: 'Countdown and timing', feature: 'Changing the multiplier',
    platforms: ['All'],
    steps: ['Set "Audio length ×" to 2, replay the same long sentence as in C-03.'],
    expected: 'The turn grows accordingly (2 × audio + 0.5 s, up to the maximum).',
  },
  {
    id: 'C-05', priority: 'P0', area: 'Countdown and timing', feature: 'More time (+5 s)',
    platforms: ['All'],
    steps: ['During your turn press "+5 s" (desktop: also the + key).'],
    expected: 'The remaining time grows by 5 seconds immediately; the next sentence starts 5 s later.',
  },
  {
    id: 'C-06', priority: 'P0', area: 'Countdown and timing', feature: 'Pause and resume during the countdown',
    platforms: ['All'],
    steps: ['During your turn, press pause. Wait 10 s. Press play.'],
    expected: 'The countdown continues from where it stopped; the sentence is not replayed.',
  },
  {
    id: 'C-07', priority: 'P0', area: 'Countdown and timing', feature: 'Pause and resume during speech',
    platforms: ['All'],
    steps: ['Pause while the voice is speaking. Press play.'],
    expected: 'That sentence restarts from its beginning (by design). Only one voice is heard.',
  },
  {
    id: 'C-08', priority: 'P0', area: 'Countdown and timing', feature: 'No double playback',
    platforms: ['All'],
    steps: ['While practice runs, switch Repeat → Shadow → Listen → Repeat quickly; press → and ← several times quickly; press R.'],
    expected: 'Never two voices at once, never a skipped or duplicated sentence, no frozen countdown.',
  },
  {
    id: 'C-09', priority: 'P1', area: 'Countdown and timing', feature: 'Manual turn and Continue',
    platforms: ['All'],
    steps: ['Your turn → Manual. Play a sentence; wait 30 s; press Continue (desktop: Enter).', 'Pause during a turn, then press Continue.'],
    expected: 'It waits until Continue, then moves on. Continue while paused moves to the next segment and resumes.',
  },
  {
    id: 'C-10', priority: 'P1', area: 'Countdown and timing', feature: 'Repetitions and progression',
    platforms: ['All'],
    steps: ['Set "Plays per segment" to 3. Then turn automatic progression off (Flow section).'],
    expected: 'Each sentence plays 3 times, each followed by a turn. With progression off, practice stops after each segment until you continue.',
  },
  {
    id: 'C-11', priority: 'P1', area: 'Countdown and timing', feature: 'Shadowing lead-in',
    platforms: ['All'],
    steps: ['Shadow mode with "Get-ready countdown" set to 3.'],
    expected: 'A get-ready countdown, then the voice; instructions say to speak along.',
  },
  {
    id: 'C-12', priority: 'P1', area: 'Countdown and timing', feature: 'Turn tone',
    platforms: ['All'],
    steps: ['Turn on "Soft tone when it is my turn". Practise in Repeat mode with the device not muted.'],
    expected: 'A short soft tone at the start of each turn.',
    notes: { iOS: 'Check with the ring/silent switch on silent too, and note the result.' },
  },

  // ---------------------------------------------------------------- recording
  {
    id: 'R-01', priority: 'P0', area: 'Microphone and recording', feature: 'Permission asked only on your action',
    platforms: ['All'],
    steps: ['Clear site permissions (see notes). Open Imitatio and practise without recording.', 'Then turn recording on.'],
    expected: 'No microphone prompt and no microphone indicator before you turn recording on. The prompt appears when you turn it on.',
    notes: {
      iOS: 'Reset: Safari → aA (page menu) → Website Settings → Microphone → Ask. Or Settings → Apps → Safari → Microphone.',
      Android: 'Reset: Chrome → tune/lock icon left of the address → Permissions → Microphone → Ask/Reset.',
      macOS: 'Safari: Settings → Websites → Microphone. Chrome: lock/tune icon → Site settings.',
      Windows: 'Edge/Chrome: lock icon → Permissions for this site. Also Settings → Privacy & security → Microphone must allow the browser.',
    },
  },
  {
    id: 'R-02', priority: 'P0', area: 'Microphone and recording', feature: 'Permission denied',
    platforms: ['All'],
    steps: ['Turn recording on and deny the permission.'],
    expected: 'A clear message; recording stays off; practice still works.',
  },
  {
    id: 'R-03', priority: 'P0', area: 'Microphone and recording', feature: 'Microphone released (system indicator)',
    platforms: ['All'],
    steps: [
      'Recording on, Repeat mode. Watch the system microphone indicator (see notes).',
      'Practise two sentences, then pause. Wait 3 s.',
      'Press play and pause again right as your turn begins (just after the voice finishes). Do this 5 times.',
      'Leave the Practice screen while recording; then finish a whole document.',
    ],
    expected: 'The red "Recording" label shows only during your turn. The system indicator turns OFF within about 2 s every time practice is paused, finished or left, including the quick pauses.',
    notes: {
      iOS: 'Orange dot at the top of the screen; Control Centre shows which app used the microphone.',
      iPadOS: 'Orange dot at the top of the screen.',
      Android: 'Green microphone dot/icon at the top right (Android 12+).',
      macOS: 'Orange dot in the menu bar; Control Centre names the app.',
      Windows: 'Microphone icon in the taskbar notification area.',
    },
  },
  {
    id: 'R-04', priority: 'P0', area: 'Microphone and recording', feature: 'Listen back: Model, Mine, Both',
    platforms: ['All'],
    steps: ['After a recorded turn, pause. Press Model, then Mine (My recording), then Both.'],
    expected: 'Model plays the sentence; Mine plays your recording (your voice, clear, acceptable volume); Both plays them in sequence.',
  },
  {
    id: 'R-05', priority: 'P1', area: 'Microphone and recording', feature: 'Record attempt, replace, delete',
    platforms: ['All'],
    steps: ['Paused on a segment: Record attempt → speak → Stop. Record again. Delete.'],
    expected: 'The new take replaces the old one; delete removes it; the microphone indicator turns off after Stop.',
  },
  {
    id: 'R-06', priority: 'P1', area: 'Microphone and recording', feature: 'Shadow recording with and without headphones',
    platforms: ['All'],
    steps: ['Shadow mode with recording, first with headphones, then with the loudspeaker.'],
    expected: 'With headphones your recording has mostly your voice. With the loudspeaker the model voice is also recorded (known limitation).',
  },
  {
    id: 'R-07', priority: 'P1', area: 'Microphone and recording', feature: 'Bluetooth headset',
    platforms: ['All'],
    steps: ['Connect AirPods or another Bluetooth headset. Practise with recording.'],
    expected: 'Recording and playback work. Note audio quality and any delay; Bluetooth may switch to low-quality "call" audio while the microphone is open.',
  },
  {
    id: 'R-08', priority: 'P1', area: 'Microphone and recording', feature: 'Permission revoked during use',
    platforms: ['All'],
    steps: ['While recording is on, revoke the microphone permission in the browser settings, return and continue.'],
    expected: 'A clear message; no crash; practice continues without recording.',
  },

  // ---------------------------------------------------------------- interruptions
  {
    id: 'X-01', priority: 'P0', area: 'Interruptions', feature: 'App goes to the background',
    platforms: ['All'],
    steps: ['During Repeat practice switch to another app (or tab) for 10 s, then come back.'],
    expected: 'Repeat and Shadow practice pause with a message; play resumes correctly. Listen mode may continue if the browser allows.',
  },
  {
    id: 'X-02', priority: 'P0', area: 'Interruptions', feature: 'Screen lock',
    platforms: ['iOS', 'iPadOS', 'Android'],
    steps: ['During Listen practice lock the screen for 10 s, then unlock. Repeat in Repeat mode.'],
    expected: 'Record what happens. Known: iOS stops system speech when locked. After unlocking, pressing play continues correctly without reloading; no stuck state, microphone off.',
  },
  {
    id: 'X-03', priority: 'P1', area: 'Interruptions', feature: 'Phone call, alarm or timer',
    platforms: ['iOS', 'Android'],
    steps: ['During practice with recording on, receive a call (ask someone to call) or let an alarm ring.'],
    expected: 'Practice pauses or stops cleanly; after the call it can be resumed; the microphone is released.',
  },
  {
    id: 'X-04', priority: 'P1', area: 'Interruptions', feature: 'Voice assistant or notification sounds',
    platforms: ['All'],
    steps: ['During practice, trigger Siri / Google Assistant / a notification sound.'],
    expected: 'Practice recovers; no two voices overlapping afterwards; no frozen countdown.',
  },
  {
    id: 'X-05', priority: 'P1', area: 'Interruptions', feature: 'Headphones unplugged or disconnected',
    platforms: ['All'],
    steps: ['During playback (synthetic voice and imported audio) unplug or disconnect headphones.'],
    expected: 'Playback stops or continues on the speaker; if it stalls, a message appears within a few seconds (imported audio) and play resumes.',
  },
  {
    id: 'X-06', priority: 'P1', area: 'Interruptions', feature: 'Rotation and window size',
    platforms: ['iOS', 'iPadOS', 'Android'],
    steps: ['Rotate the device during practice. On iPad also try Split View / Stage Manager.'],
    expected: 'Layout adapts, no horizontal scrolling, practice continues.',
  },
  {
    id: 'X-07', priority: 'P1', area: 'Interruptions', feature: 'Leaving the Practice screen',
    platforms: ['All'],
    steps: ['During a turn, go to My Library. Then open Progress.'],
    expected: 'Audio stops at once, the microphone indicator turns off, and the session appears in Progress.',
  },

  // ---------------------------------------------------------------- learning features
  {
    id: 'G-01', priority: 'P1', area: 'Learning features', feature: 'Guided routine',
    platforms: ['All'],
    steps: ['Practice → Guided → Beginner → Start routine on a demo paragraph. Complete all steps (skip one, adjust one).'],
    expected: '"Routine complete." Each step behaves as described; marked segments appear in Review.',
  },
  {
    id: 'G-02', priority: 'P1', area: 'Learning features', feature: 'Spaced review over real days',
    platforms: ['All'],
    steps: ['Mark three segments with different labels. Next day: Review → Practise N due → rate each segment.'],
    expected: 'Items become due on the right calendar days (1, 3, 7… days); ratings move them; nothing is due twice the same day.',
  },
  {
    id: 'G-03', priority: 'P1', area: 'Learning features', feature: 'Progress and activity export',
    platforms: ['All'],
    steps: ['Progress: check today\'s session. Export activity CSV and JSON; open them.'],
    expected: 'Measured values and estimates are labelled separately. Files contain no titles or text (see docs/DATA_DICTIONARY.md).',
  },
  {
    id: 'G-04', priority: 'P2', area: 'Learning features', feature: 'Reflection',
    platforms: ['All'],
    steps: ['Settings → After a session, ask how it felt (on). Finish a session; answer; another time press Skip.'],
    expected: 'Answers appear in Progress; Skip saves nothing.',
  },
  {
    id: 'A-01', priority: 'P1', area: 'Learning features', feature: 'Imported human audio',
    platforms: ['All'],
    steps: ['Import an MP3 or M4A (30–60 s, one speaker). Split at phrase ends; add transcripts; save; practise in Repeat and Shadow.'],
    expected: 'Exactly the chosen interval plays; the countdown follows; on iPhone it plays on the first tap.',
  },

  // ---------------------------------------------------------------- accessibility and comfort
  {
    id: 'Y-01', priority: 'P1', area: 'Accessibility', feature: 'Screen reader',
    platforms: ['All'],
    steps: ['Turn on the screen reader (see notes). Import a text and run a Repeat session using only the screen reader.'],
    expected: 'Every control has a meaningful name; "Your turn. N seconds." is announced once per turn, not every second; you can pause, continue and add time.',
    notes: {
      iOS: 'VoiceOver: Settings → Accessibility → VoiceOver (or triple-click the side button if set).',
      iPadOS: 'VoiceOver, as on iPhone.',
      Android: 'TalkBack: Settings → Accessibility → TalkBack.',
      macOS: 'VoiceOver: Cmd + F5.',
      Windows: 'Narrator: Win + Ctrl + Enter, or NVDA (free).',
    },
  },
  {
    id: 'Y-02', priority: 'P1', area: 'Accessibility', feature: 'Keyboard only',
    platforms: ['macOS', 'Windows', 'iPadOS'],
    steps: ['From the page top press Tab. Use Space, ←, →, R, + and Enter in Practice.'],
    expected: '"Skip to content" appears first; focus is always visible; all shortcuts work.',
    notes: { macOS: 'Safari needs "Press Tab to highlight each item" (Settings → Advanced) to tab to buttons.', iPadOS: 'With a hardware keyboard.' },
  },
  {
    id: 'Y-03', priority: 'P1', area: 'Accessibility', feature: 'Text size, themes and zoom',
    platforms: ['All'],
    steps: ['Settings → largest text size; try dark and sepia. Desktop: browser zoom 200%.'],
    expected: 'Everything readable; nothing overlaps or is cut off; no horizontal scrolling on phones.',
  },

  // ---------------------------------------------------------------- bilingual reading (0.3)
  {
    id: 'B-01', priority: 'P0', area: 'Bilingual reading', feature: 'Add a text with a translation',
    platforms: ['All'],
    steps: [
      'Add to library → Paste text. Title, Text to practise: a few paragraphs in the language you practise.',
      'Add a translation (optional): paste a translation in a language you know (or Import from file). Continue.',
      'Check both languages on the Review step, then Save and practise.',
    ],
    expected: 'The translation appears in soft blue beside (large screen) or below (phone) the current sentence, in its own language. It is never read aloud, in any mode.',
  },
  {
    id: 'B-02', priority: 'P0', area: 'Bilingual reading', feature: 'Text and Translation switches: four views',
    platforms: ['All'],
    steps: [
      'In Practice, use the Text and Translation switches next to Phrases | Sentences | Paragraphs: both on; Text only; Translation only; both off.',
      'With the text off, start Repeat. Use "Reveal text" and "Reveal translation".',
      'Close and reopen the app.',
    ],
    expected: 'Each switch changes only its own part. Turning the text off for the first time also hides the translation (listening); turning the translation on while the text is off is remembered (reverse translation). Reveal shows the part for the current segment only. Choices survive reopening. On a phone both switches are icon buttons on the same row as the units, and the countdown stays above the controls.',
  },
  {
    id: 'B-03', priority: 'P1', area: 'Bilingual reading', feature: 'Layout and long translations',
    platforms: ['macOS', 'Windows', 'iPadOS'],
    steps: ['Settings → Translations → "On large screens, show the translation": try Beside and Below, in Repeat and Listen.', 'Practise a long paragraph at the Paragraphs unit.'],
    expected: 'Beside: two columns; Below: translation under the text. Long translations are left-aligned and easy to read. No horizontal scrolling.',
  },
  {
    id: 'B-04', priority: 'P0', area: 'Bilingual reading', feature: 'Uncertain matches are labelled',
    platforms: ['All'],
    steps: ['Use a translation that joins two sentences into one, or leaves one out. Step through the practice text.'],
    expected: 'Where Imitatio is unsure, the translation says "Approximate match · Check alignment"; a sentence with no translation says "No translation is aligned with this part." Note any wrong translation that is shown without a label.',
  },
  {
    id: 'B-05', priority: 'P0', area: 'Bilingual reading', feature: 'Correct the alignment',
    platforms: ['All'],
    steps: [
      'Check alignment (link in practice or in Edit text). Use "To check" to see uncertain rows. Fix one with the arrows, Split or Join with next. Save.',
      'Return to Practice and check the corrected sentences at Sentences, Phrases and Paragraphs.',
    ],
    expected: 'Rows show their status (Checked, Automatic, To check, No match). After saving, every row is Checked and practice shows the corrected translation at every unit.',
  },
  {
    id: 'B-06', priority: 'P0', area: 'Bilingual reading', feature: 'Corrections survive editing',
    platforms: ['All'],
    steps: ['After B-05, Edit text: change one sentence of the practice text (or of the translation) elsewhere in the document. Save changes. Open Check alignment.'],
    expected: 'The edit page says your corrections were kept where the sentences did not change. Your corrected rows are still Checked; only the rows around the edit are "To check".',
  },
  {
    id: 'B-07', priority: 'P1', area: 'Bilingual reading', feature: 'Unit changes keep the place',
    platforms: ['All'],
    steps: ['While practising a bilingual text, switch Sentences → Phrases → Paragraphs → Sentences, also while playing.'],
    expected: 'You stay at the same place in the text; the translation follows the unit; nothing is played twice; a recording in progress is not cut short.',
  },
  {
    id: 'B-08', priority: 'P1', area: 'Bilingual reading', feature: 'Other writing systems',
    platforms: ['All'],
    steps: ['Add a translation in Arabic, Hebrew or Persian, and one in Chinese or Japanese (any short text you can check). Optionally Thai with "Each line of the translation is one sentence".'],
    expected: 'Right-to-left translations are shown right to left; Chinese and Japanese are split at 。！？; Thai lines are one sentence each.',
  },
  {
    id: 'B-09', priority: 'P0', area: 'Bilingual reading', feature: 'Backup with translations',
    platforms: ['All'],
    steps: ['Export a backup (either kind). Delete all data. Restore the backup. Open the bilingual text and Check alignment.'],
    expected: 'Translation, your corrections and the Text/Translation choices are back.',
  },
  {
    id: 'B-10', priority: 'P1', area: 'Bilingual reading', feature: 'Offline',
    platforms: ['All'],
    steps: ['After one online visit, turn on airplane mode. Add a bilingual text, practise it and open Check alignment.'],
    expected: 'Everything works offline.',
  },

  // ---------------------------------------------------------------- privacy
  {
    id: 'P-01', priority: 'P1', area: 'Privacy', feature: 'No network traffic during practice',
    platforms: ['macOS', 'Windows'],
    steps: ['Open the browser developer tools → Network. Reload. Practise with a local voice and recording on.'],
    expected: 'Only the app\'s own files load (from the same address). No analytics, no uploads.',
  },
  {
    id: 'P-02', priority: 'P1', area: 'Privacy', feature: 'Delete all data',
    platforms: ['All'],
    steps: ['Settings → Delete all data… → Delete everything. Reload the app.'],
    expected: 'Library, Review, Progress and recordings are empty after reload.',
  },

  // ---------------------------------------------------------------- endurance
  {
    id: 'L-01', priority: 'P1', area: 'Endurance', feature: '30-minute session',
    platforms: ['All'],
    steps: ['Practise continuously for 30 minutes (Repeat with recording, then Shadow).'],
    expected: 'No slowdown, no stuck countdown, no growing delay; the screen stays awake while practice runs (where supported); Progress shows about 30 minutes. Note battery use and heat.',
  },
];
