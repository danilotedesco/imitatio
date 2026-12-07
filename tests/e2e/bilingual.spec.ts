import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './support';
import { installFakeSpeech, TEXT } from './fakeSpeech';
import { addBilingual, EN, EN_TEXT, FR, noHorizontalScroll, spoken } from './bilingual-helpers';

/**
 * Bilingual reading (v0.3): a practice text with an optional translation, the
 * quick unit control, and the alignment editor. Speech is the deterministic fake
 * engine; it logs every utterance with its language.
 */

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

const translation = (page: Page) => page.getByTestId('translation');

test('add a text with a translation; the aligned translation follows the practice text', async ({ page }) => {
  await addBilingual(page);
  await expect(page.getByTestId('current-sentence')).toHaveText(FR[0]);
  await expect(page.getByTestId('current-sentence')).toHaveAttribute('lang', 'fr-FR');
  await expect(translation(page)).toContainText(EN[0]);
  await expect(translation(page).locator('p')).toHaveAttribute('lang', 'en-GB');
  // The translator joined French sentences 2 and 3: both show the same English sentence, marked as wider.
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(translation(page)).toContainText(EN[1]);
  await expect(translation(page)).toContainText('Translation of a longer passage');
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(page.getByTestId('current-sentence')).toHaveText(FR[2]);
  await expect(translation(page)).toContainText(EN[1]);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(translation(page).locator('p')).toHaveText(EN[2]);
  await page.goto('./#/library');
  await expect(page.getByTestId('translation-badge')).toContainText('English (British)');
});

test('show and hide the translation with the button and the T key; the choice is remembered', async ({ page }) => {
  await addBilingual(page);
  const toggle = page.getByTestId('toggle-translation');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(translation(page)).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAccessibleName('Show translation');
  await page.reload();
  await expect(page.getByTestId('current-sentence')).toBeVisible();
  await expect(translation(page)).toHaveCount(0);
  await page.keyboard.press('t');
  await expect(translation(page)).toContainText(EN[0]);
  // Listen mode: side by side, paragraph by paragraph, with the aligned sentence highlighted.
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await expect(page.getByTestId('reader-translation')).toHaveCount(2);
  await expect(page.locator('.ref-sent.current')).toHaveText(EN[0]);
  // Clicking a translation sentence moves to the practice text it belongs to.
  await page.locator('.ref-sent', { hasText: EN[2] }).click();
  await expect(page.getByTestId('position')).toHaveText('4 / 5');
  await expect(page.locator('.seg.current')).toHaveText(FR[3]);
  await page.keyboard.press('t');
  await expect(page.getByTestId('reader-translation')).toHaveCount(0);
});

test('audio is generated only for the practice language', async ({ page }) => {
  await addBilingual(page);
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.getByTestId('play').click();
  await expect(page.getByTestId('position')).toHaveText('4 / 5', { timeout: 20000 });
  await page.getByTestId('play').click();
  // Repeat mode with the model / mine comparison also speaks only French.
  await page.getByRole('button', { name: 'Repeat', exact: true }).click();
  await page.getByTestId('play').click();
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 8000 });
  await page.getByTestId('play').click();
  const s = await spoken(page);
  expect(s.length).toBeGreaterThanOrEqual(4);
  for (const u of s) {
    expect(u.lang.startsWith('fr')).toBe(true);
    expect(FR).toContain(u.text);
  }
  for (const en of EN) expect(s.some((u) => u.text.includes(en.slice(0, 20)))).toBe(false);
});

test('Phrases | Sentences | Paragraphs: keeps the place, updates the translation and remembers the unit', async ({ page }) => {
  await addBilingual(page);
  const unit = (id: string) => page.getByTestId(`level-${id}`);
  await expect(unit('sentence')).toHaveAttribute('aria-checked', 'true');
  // Phrases: "Le samedi matin, | je vais au marché avec ma voisine."
  await unit('phrase').click();
  await expect(unit('phrase')).toHaveAttribute('aria-checked', 'true');
  await expect(unit('sentence')).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('current-sentence')).toHaveText('Le samedi matin,');
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(page.getByTestId('current-sentence')).toHaveText('je vais au marché avec ma voisine.');
  await expect(translation(page)).toContainText(EN[0]);
  await expect(translation(page)).toContainText('Translation of the whole sentence');
  // Paragraphs: the whole first paragraph and its whole translation.
  await unit('paragraph').click();
  await expect(page.getByTestId('position')).toHaveText('1 / 2');
  await expect(page.getByTestId('current-sentence')).toHaveText(FR.slice(0, 3).join(' '));
  await expect(translation(page).locator('p')).toHaveText(`${EN[0]} ${EN[1]}`);
  // Back to phrases: the same phrase as before, not the start of the paragraph.
  await unit('phrase').click();
  await expect(page.getByTestId('current-sentence')).toHaveText('je vais au marché avec ma voisine.');
  // Sentences: the sentence that contains that phrase.
  await unit('sentence').click();
  await expect(page.getByTestId('position')).toHaveText('1 / 5');
  // The unit and position are remembered.
  await page.getByRole('button', { name: 'Next segment' }).click();
  await page.getByRole('button', { name: 'Next segment' }).click();
  await unit('paragraph').click();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByTestId('level-paragraph')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('current-sentence')).toHaveText(FR.slice(0, 3).join(' '));
});

test('changing the unit while practising carries on from the same place without double playback', async ({ page }) => {
  await addBilingual(page);
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.getByTestId('play').click();
  await expect(page.getByTestId('position')).toHaveText('2 / 5', { timeout: 10000 });
  await page.getByTestId('level-paragraph').click();
  await expect(page.getByTestId('position')).toHaveText('1 / 2');
  await expect(page.getByTestId('play')).toHaveAttribute('aria-label', 'Pause');
  await expect(page.getByTestId('position')).toHaveText('2 / 2', { timeout: 15000 });
  const max = await page.evaluate(() => (window as unknown as { __maxQueue: number }).__maxQueue);
  expect(max).toBeLessThanOrEqual(1);
  const s = await spoken(page);
  // The first paragraph was spoken in full after the switch, then the second: nothing skipped.
  expect(s.some((u) => u.text === FR.slice(0, 3).join(' '))).toBe(true);
  expect(s.some((u) => u.text === FR.slice(3).join(' '))).toBe(true);
});

test('the unit cannot change during a manual recording, so the recording is never cut short', async ({ page }) => {
  await addBilingual(page);
  await page.getByRole('button', { name: 'Record attempt' }).click();
  await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible();
  await expect(page.getByTestId('level-phrase')).toBeDisabled();
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await expect(page.getByRole('button', { name: 'Record again' })).toBeVisible();
  await expect(page.getByTestId('level-phrase')).toBeEnabled();
  await page.getByTestId('level-phrase').click();
  await page.getByTestId('level-sentence').click();
  // The recording of the first sentence is still there after switching away and back.
  await expect(page.getByRole('button', { name: 'Record again' })).toBeVisible();
});

test('correct the alignment by hand; practice uses the correction; reset to automatic', async ({ page }) => {
  const id = await addBilingual(page);
  await page.goto(`./#/doc/${id}`);
  await page.getByRole('link', { name: 'Check alignment' }).click();
  await expect(page.getByRole('heading', { name: 'Check alignment' })).toBeVisible();
  const rows = page.getByTestId('align-row');
  await expect(rows).toHaveCount(4);
  await expect(page.getByRole('button', { name: /To check \(1\)/ })).toBeVisible();
  // Row 2 pairs French sentences 2 and 3 with one English sentence. Split it.
  await rows.nth(1).getByRole('button', { name: 'Split' }).click();
  await expect(rows).toHaveCount(5);
  await page.getByTestId('save-alignment').first().click();
  await expect(page.getByText('Every row is marked as checked, and practice uses this alignment.')).toBeVisible();
  await page.goto(`./#/practice/${id}`);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(translation(page).locator('p')).toHaveText(EN[1]);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(page.getByText('No translation is aligned with this part.')).toBeVisible();
  // Move the English sentence back down to the third French sentence with the arrow, then reset.
  await page.goto(`./#/align/${id}`);
  await rows.nth(1).getByRole('button', { name: /Move the last translation sentence of row 2 to the row below/ }).click();
  await expect(rows.nth(1)).toContainText('No translation');
  await page.getByRole('button', { name: 'Reset to automatic' }).click();
  await expect(rows).toHaveCount(4);
  await page.getByTestId('save-alignment').first().click();
  await expect(page.getByText('The automatic alignment is used.')).toBeVisible();
  await noHorizontalScroll(page);
});

test('edit and remove a translation; import a translation from a file', async ({ page }) => {
  const id = await addBilingual(page);
  await page.goto(`./#/doc/${id}`);
  await page.getByTestId('translation-text').fill('Saturday. Market. Neighbour.\n\nCoffee. Favourite.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.goto(`./#/practice/${id}`);
  await expect(translation(page)).toContainText('Saturday.');
  // Import a translation file (Markdown) on the edit page.
  await page.goto(`./#/doc/${id}`);
  await page.getByTestId('translation-file').setInputFiles(`${process.cwd()}/tests/fixtures/sample.md`);
  await expect(page.getByTestId('translation-text')).not.toHaveValue(/Saturday/);
  await expect(page.getByTestId('translation-text')).not.toHaveValue('');
  // Remove it: the document becomes monolingual again.
  await page.getByRole('button', { name: 'Remove translation' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.goto(`./#/practice/${id}`);
  await expect(page.getByTestId('current-sentence')).toBeVisible();
  await expect(page.getByTestId('toggle-translation')).toHaveCount(0);
  await expect(translation(page)).toHaveCount(0);
  await page.goto('./#/library');
  await expect(page.getByTestId('translation-badge')).toHaveCount(0);
});

test('import both texts from files on the Add to library page', async ({ page }) => {
  await page.goto('./#/import?tab=paste');
  await page.getByTestId('practice-file').setInputFiles({ name: 'chapitre.txt', mimeType: 'text/plain', buffer: Buffer.from(FR.join(' ')) });
  await expect(page.getByTestId('paste-text')).toHaveValue(FR.join(' '));
  await expect(page.getByLabel('Title')).toHaveValue('chapitre');
  await page.getByTestId('add-translation').click();
  await page.getByTestId('translation-file').setInputFiles({ name: 'chapter.txt', mimeType: 'text/plain', buffer: Buffer.from(EN_TEXT) });
  await expect(page.getByTestId('translation-text')).toHaveValue(EN_TEXT);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByLabel('Translation language')).toHaveValue(/^en-/);
  await page.getByLabel('Language and accent to practise').selectOption('fr-FR');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(translation(page)).toContainText(EN[0]);
});

test('a text without a translation works exactly as before', async ({ page }) => {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Title').fill('Monolingual');
  await page.getByLabel('Text to practise').fill(TEXT);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Language and accent to practise').selectOption('en-US');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('position')).toHaveText('1 / 5');
  await expect(page.getByTestId('toggle-translation')).toHaveCount(0);
  await expect(translation(page)).toHaveCount(0);
  await expect(page.getByTestId('level-sentence')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('play').click();
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 5000 });
  await page.getByTestId('play').click();
});

test('the translation survives a backup, delete everything and restore', async ({ page }) => {
  const id = await addBilingual(page, 'Backed up bilingual');
  await page.goto('./#/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup without audio' }).click()]);
  const path = (await dl.path())!;
  const backup = JSON.parse(readFileSync(path, 'utf8'));
  expect(backup.version).toBe(3);
  expect(backup.docs[0].translation).toMatchObject({ lang: 'en-GB', text: EN_TEXT });
  expect(backup.settings.showTranslation).toBe(true);
  await page.getByRole('button', { name: 'Delete all data…' }).click();
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('All data was deleted.')).toBeVisible();
  await page.getByLabel('Backup file to restore').setInputFiles(path);
  await expect(page.getByText(/Restored 1 texts/)).toBeVisible();
  await page.goto(`./#/practice/${id}`);
  await expect(translation(page)).toContainText(EN[0]);
});

test('keyboard and screen-reader access to the new controls', async ({ page }) => {
  await addBilingual(page);
  await expect(page.getByRole('radiogroup', { name: 'Practice unit' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Paragraphs' })).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('radio', { name: 'Paragraphs' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: 'Paragraphs' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: 'Hide translation' })).toBeVisible();
  // The translation is announced as such for screen readers.
  await expect(translation(page)).toContainText(/Translation( \(approximate match\))?:/);
});

test('a unit change during an automatic recording waits until the recording ends', async ({ page }) => {
  await addBilingual(page);
  await page.getByRole('button', { name: /^Settings$/ }).click();
  await page.getByLabel(/Record me during/).click();
  await expect(page.getByLabel(/Record me during/)).toBeChecked();
  await page.getByRole('button', { name: /^Settings$/ }).click();
  await page.getByTestId('play').click();
  await expect(page.locator('.rec', { hasText: 'Recording' })).toBeVisible({ timeout: 8000 });
  await page.getByTestId('level-phrase').click();
  await expect(page.getByText('Switching to phrases when this recording ends.')).toBeVisible();
  // The recording is not cut short: the unit changes only after the learner's turn.
  await expect(page.getByTestId('level-phrase')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('Switching to phrases when this recording ends.')).toHaveCount(0, { timeout: 15000 });
  await page.getByTestId('play').click();
  await page.getByTestId('level-sentence').click();
  await page.getByLabel('Position in document').fill('0');
  await expect(page.getByTestId('current-sentence')).toHaveText(FR[0]);
  // The take of the first sentence was saved.
  await expect(page.getByRole('button', { name: 'Record again' })).toBeVisible();
});
