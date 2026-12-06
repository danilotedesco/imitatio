# Decisions

Status keys: **Pending** (needs your approval), **Approved** (you decided), **Adopted** (routine decision taken under professional best practice; can be revisited).

Reply with the decision ID and letter, e.g. "D1 A, D2 A, D3 B".

---

## Decisions awaiting approval

### D1 — Application architecture (Pending; development proceeds on the recommendation)
**Question:** What should Imitatio be built as?
- **A. Local-first installable web app (PWA), wrapped later as native apps with Capacitor (iOS/Android) and Tauri (desktop).** + One codebase, instant start, offline, private, free hosting, no cold starts. − iOS stops system speech when the screen locks; App Store presence only after wrapping.
- **B. Cross-platform native app now (Flutter or React Native).** + Full background audio and native speech everywhere. − Several times the effort, store fees and reviews before you can use it, slower iteration.
- **C. Keep a web front end with a server back end (as in v1).** + Server-side engines (e.g. edge-tts) and MP3 rendering. − Cold starts or hosting costs, text leaves the device, no offline use.

**Recommendation: A.** It meets every stated priority now and keeps B's benefits reachable later without a rewrite.

### D2 — Natural voices strategy (Pending)
**Question:** How should Imitatio get natural-sounding voices beyond what each device provides?
- **A. Device voices now; add an optional offline neural engine (Piper, downloaded per voice) in Phase 2; optional bring-your-own-key cloud engines later.** + Free, private, offline, consistent quality; enables MP3 export and delayed shadowing. − Each voice is a 20–75 MB download; no Latin voice.
- **B. Also bring back edge-tts through a small self-hosted helper.** + Excellent free voices in all languages. − Unofficial service that can stop working, needs a server (cold starts), sends text to Microsoft.
- **C. Cloud first: require an API key (Azure/Google/ElevenLabs).** + Best quality immediately. − Paid, online only, sends documents to a third party.

**Recommendation: A.**

### D3 — Open-source licence (Pending; code is "all rights reserved" until decided)
**Question:** Which licence should Imitatio use?
- **A. GPL-3.0-or-later.** + Lets us bundle eSpeak-NG-based engines (Piper, Kokoro's phonemizer, eSpeak Latin) directly; keeps derivatives open. − Others cannot reuse the code in closed-source apps.
- **B. MIT.** + Most permissive and simplest. − GPL engines must stay separately loaded optional modules, which complicates Phase 2.
- **C. Keep private for now.** + Decide later. − Cannot accept outside contributions or publish as open source.

**Recommendation: A**, because the best free offline voices depend on GPL components.

### D4 — Where the new code lives (Pending)
**Question:** Where should Imitatio v2 be published?
- **A. A `v2` branch of `danilotedesco/imitatio`; `main` stays as v1 until you approve the switch.** + History and issues stay together; nothing changes for v1 users. − Repository still carries v1's large history.
- **B. A new repository (e.g. `imitatio-lab`), linking to the old one.** + Clean, small history. − Two repositories to maintain.
- **C. Keep it local only (project folder) for now.** + Nothing is public. − No backup on GitHub, no CI, harder to install on phones.

**Recommendation: A.** I will only push after you approve; GitHub Pages deployment is a separate approval.

### D5 — Latin pronunciation (Pending)
**Question:** Which Latin pronunciation should Imitatio offer?
- **A. Italian voice as an approximation (as in v1, close to ecclesiastical Latin).** + Natural-sounding. − Not classical pronunciation.
- **B. eSpeak-NG Latin (classical rules).** + Rule-based classical pronunciation, offline. − Robotic voice; GPL (see D3).
- **C. Both, selectable per document.** + Covers ecclesiastical and classical study. − Slightly more settings.

**Recommendation: C.** A is already implemented; B arrives with the Phase 2 engine work.

---

## Adopted decisions (routine)

| ID | Decision | Reason |
|---|---|---|
| A1 | React 19 + TypeScript + Vite | Continuity with v1 (React), large ecosystem, typed code for long-term maintenance |
| A2 | IndexedDB via `idb` for documents, progress, recordings; localStorage for settings | Large quota, works offline, supports Blobs |
| A3 | Hash-based routing | Works on any static host, sub-folders (GitHub Pages) and offline |
| A4 | pdf.js **legacy** build | Modern build uses `Promise.try`, missing on iOS < 18.2 and Node 22 |
| A5 | Sentence segmentation by rules with per-language abbreviation lists (en, fr, it, es, pt, de, la) instead of `Intl.Segmenter` | `Intl.Segmenter` splits after "Dr." and "Sr." in several languages; rules are testable and identical on every browser |
| A6 | Pause during playback restarts that playback; pause during a countdown keeps the remaining time | `speechSynthesis.pause()` is unreliable on Chrome/Android |
| A7 | Keep only the latest recording per segment | Bounded storage; simple compare UI |
| A8 | Statistics count time and repetitions only; no pronunciation scores | Spec forbids unvalidated scores |
| A9 | Original app moved to `legacy/` on branch `v2`, tagged `v1-original`; committed virtual environments, logs and build output removed from the v2 tree | Preserve v1 while keeping v2 lean (v1 files remain in history and the tag) |
| A10 | Text conventions: `# ` = chapter, `target || prompt` = pair | Editable by hand, no hidden structure |
| A11 | Language guess from stop-words only pre-selects the picker | The user always confirms the language |
| A12 | CSV import keeps v1's prompt/response format; the user chooses which column to practise | Preserve useful v1 functionality |
| A13 | Text over ≈ 220 characters is spoken in chunks | Chrome stops long utterances after ~15 s |
| A14 | A small set of sample texts written for Imitatio (plus Caesar, public domain) | Lets a new user try the flow; saved as ordinary editable documents titled "Sample" |

## Human approvals log

| Date | Item | Decision |
|---|---|---|
| — | — | (none yet) |
