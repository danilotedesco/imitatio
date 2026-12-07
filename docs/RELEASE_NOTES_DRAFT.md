# Release text for Imitatio 0.3.0 (decision D8)

**Status:** notice approved 7 Dec and added to the README and the About page. Not yet on the public site.

The public site serves **0.1.0**. Version 0.2.0 was never deployed, so the next public release goes from 0.1.0 straight to 0.3.0 and includes everything in 0.2.0 (see CHANGELOG). Recommended version number: **0.3.0** (new features, no breaking change to data formats; 0.x because Imitatio is experimental).

## 1. "Experimental" notice (approved 7 Dec)

Shown in the README, at the top of the About page and in the GitHub release:

> **Experimental.** Imitatio is an experimental, personal project. It has been tested automatically in several browsers and by its author on real devices, but it has not been studied with learners, and there is no evidence yet that it improves pronunciation or fluency. It does not score your pronunciation. Voice quality depends on your device. Translations are lined up automatically and can be wrong; uncertain matches are labelled. Back up your library before upgrading.

## 2. Release note (GitHub release, site banner text)

> **Imitatio 0.3 (experimental)**
>
> New:
> - **bilingual reading**: add a translation in a language you know; it is shown beside or below the text you practise, lined up sentence by sentence, and never read aloud. Show or hide the text and the translation independently (for example, translation only, to say the sentence yourself before you hear it). Matches Imitatio is unsure of are labelled, and you can correct them;
> - **Phrases | Sentences | Paragraphs** directly on the practice page, without losing your place;
> - a new, calmer look, with colours for listening, your turn, translations and recording;
> - guided practice routine;
> - review of difficult sentences on later days;
> - recording and comparison;
> - practice with your own audio recordings;
> - progress with time and history;
> - backups with or without audio;
> - more languages and accents.
>
> **If you used Imitatio 0.1 on this device:**
> - The first time 0.3 opens, it updates your library to a new format. Your texts, progress and recordings are kept.
> - **This update cannot be undone:** version 0.1 cannot open the updated library.
> - Before updating, Imitatio offers to save a backup of your library as it is. We recommend saving it.
> - If Imitatio is open in another tab, close it first.
>
> **Experimental.** Imitatio is an experimental, personal project. It has been tested automatically in several browsers and by its author on real devices, but it has not been studied with learners, and there is no evidence yet that it improves pronunciation or fluency. It does not score your pronunciation. Voice quality depends on your device. Translations are lined up automatically and can be wrong; uncertain matches are labelled. Back up your library before upgrading.

## 3. Pre-upgrade screen (implemented, shown once per device with 0.1 data)

Title: "Imitatio has been updated". The text explains:
- the new format;
- that the data is kept;
- that 0.1 cannot open the updated library.

Buttons:
- "Save backup (texts and progress)": the 0.1 format, which 0.1 and 0.2 can both restore;
- "Save backup with N recordings": a complete ZIP backup, shown only if there are recordings; 0.2 or later can restore it;
- "Continue to Imitatio".

## 4. Backup formats and which versions restore them

| File | Made by | Restorable by |
|---|---|---|
| JSON, version 1 | 0.1, and the 0.2 pre-upgrade screen | 0.1 and 0.2 |
| JSON, version 2 | 0.2 release candidate 1 (not released) | 0.2 |
| JSON, version 3 (adds settings) | 0.2 | 0.2 and later. **Not 0.1** (0.1 would import the texts, progress and statistics and ignore the rest; this was not tested) |
| Complete backup (ZIP, format 1) | 0.2, and the pre-upgrade screen | 0.2 and later. Not 0.1 |

## 5. Recovery if 0.2 must be withdrawn

There is no automatic rollback. Tested in desktop Chrome with `testing/upgrade/run.sh`:
1. 0.1 cannot open a library that 0.2 has upgraded.
2. The site's data must be deleted, which removes everything stored by Imitatio in that browser.
3. The pre-upgrade backup (JSON version 1) is then restored in 0.1.

Recordings cannot be restored into 0.1. This path loses anything created after the upgrade unless it is re-entered. It is a last resort. The preferred response to a defect is a fixed newer version.
