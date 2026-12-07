# Draft release text for Imitatio 0.2 (decision D8: not active)

**Status: draft for your approval.** None of this text is in the app or on the site yet, except the pre-upgrade screen (already implemented; it appears only to people who used 0.1 on that device).

## 1. "Experimental" designation

Short label, for the About page header, the Settings "About" card and the README title line:

> **Experimental.** Imitatio's methods are informed by research on listening, repetition and shadowing, but Imitatio itself has not yet been studied. It does not assess or score your pronunciation.

Longer note, for the About page:

> Imitatio is experimental software. It has been tested automatically in several browsers, and on real devices by its author [to be completed after the device tests]. It has not been evaluated with learners, and there is no evidence yet that using it improves pronunciation, accent or fluency. Known limitations: [link to KNOWN_ISSUES].

## 2. Release note (GitHub release, site banner text)

> **Imitatio 0.2 (experimental)**
>
> New:
> - guided practice routine;
> - review of difficult sentences on later days;
> - recording and comparison;
> - practice with your own audio recordings;
> - progress with time and history;
> - backups with or without audio;
> - more languages and accents.
>
> **If you used Imitatio 0.1 on this device:**
> - The first time 0.2 opens, it updates your library to a new format. Your texts, progress and recordings are kept.
> - **This update cannot be undone:** version 0.1 cannot open the updated library.
> - Before updating, Imitatio offers to save a backup of your library as it is. We recommend saving it.
> - If Imitatio is open in another tab, close it first.
>
> Imitatio is experimental: see the About page for what this means.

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
