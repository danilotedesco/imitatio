# Screenshots: before (0.2) and after (0.3)

Captured with `tests/e2e/screens-compare.spec.ts` in Chrome, with the same documents and steps for both builds (desktop 1280 × 860; phone = Pixel 7 emulation). Speech is the test engine, so the voice name reads “Test Online FR”.

Regenerate: `npm run build && SCREENSHOTS=docs/screenshots/after npx playwright test screens-compare --project desktop`. The "after" set was recaptured on 7 Dec 2026 after the release refinements (Text and Translation switches, layouts, approximate-match labels, row status in Check alignment).

## Before and after

| Screen | Before (0.2) | After (0.3) |
|---|---|---|
| desktop home | ![](before/desktop-home.png) | ![](after/desktop-home.png) |
| desktop import | ![](before/desktop-import.png) | ![](after/desktop-import.png) |
| desktop library dark | ![](before/desktop-library-dark.png) | ![](after/desktop-library-dark.png) |
| desktop library sepia | ![](before/desktop-library-sepia.png) | ![](after/desktop-library-sepia.png) |
| desktop library | ![](before/desktop-library.png) | ![](after/desktop-library.png) |
| desktop practice dark | ![](before/desktop-practice-dark.png) | ![](after/desktop-practice-dark.png) |
| desktop practice listen | ![](before/desktop-practice-listen.png) | ![](after/desktop-practice-listen.png) |
| desktop practice repeat | ![](before/desktop-practice-repeat.png) | ![](after/desktop-practice-repeat.png) |
| desktop practice sepia | ![](before/desktop-practice-sepia.png) | ![](after/desktop-practice-sepia.png) |
| desktop progress | ![](before/desktop-progress.png) | ![](after/desktop-progress.png) |
| desktop settings | ![](before/desktop-settings.png) | ![](after/desktop-settings.png) |
| phone home | ![](before/phone-home.png) | ![](after/phone-home.png) |
| phone import | ![](before/phone-import.png) | ![](after/phone-import.png) |
| phone library dark | ![](before/phone-library-dark.png) | ![](after/phone-library-dark.png) |
| phone library sepia | ![](before/phone-library-sepia.png) | ![](after/phone-library-sepia.png) |
| phone library | ![](before/phone-library.png) | ![](after/phone-library.png) |
| phone practice dark | ![](before/phone-practice-dark.png) | ![](after/phone-practice-dark.png) |
| phone practice listen | ![](before/phone-practice-listen.png) | ![](after/phone-practice-listen.png) |
| phone practice repeat | ![](before/phone-practice-repeat.png) | ![](after/phone-practice-repeat.png) |
| phone practice sepia | ![](before/phone-practice-sepia.png) | ![](after/phone-practice-sepia.png) |
| phone progress | ![](before/phone-progress.png) | ![](after/phone-progress.png) |
| phone settings | ![](before/phone-settings.png) | ![](after/phone-settings.png) |

## New in 0.3

| Screen | After (0.3) |
|---|---|
| desktop align | ![](after/desktop-align.png) |
| desktop import bilingual | ![](after/desktop-import-bilingual.png) |
| desktop practice bilingual dark | ![](after/desktop-practice-bilingual-dark.png) |
| desktop practice bilingual listen | ![](after/desktop-practice-bilingual-listen.png) |
| desktop practice bilingual paused (translation beside, the default on large screens) | ![](after/desktop-practice-bilingual-paused.png) |
| desktop practice bilingual stacked (translation below) | ![](after/desktop-practice-bilingual-stacked.png) |
| desktop practice bilingual reverse (text hidden, translation shown) | ![](after/desktop-practice-bilingual-reverse.png) |
| desktop practice bilingual sepia | ![](after/desktop-practice-bilingual-sepia.png) |
| phone align | ![](after/phone-align.png) |
| phone import bilingual | ![](after/phone-import-bilingual.png) |
| phone practice bilingual dark | ![](after/phone-practice-bilingual-dark.png) |
| phone practice bilingual listen | ![](after/phone-practice-bilingual-listen.png) |
| phone practice bilingual paused | ![](after/phone-practice-bilingual-paused.png) |
| phone practice bilingual stacked (phones always stack) | ![](after/phone-practice-bilingual-stacked.png) |
| phone practice bilingual reverse (text hidden, translation shown) | ![](after/phone-practice-bilingual-reverse.png) |
| phone practice bilingual sepia | ![](after/phone-practice-bilingual-sepia.png) |
