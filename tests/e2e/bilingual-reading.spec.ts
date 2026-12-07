import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from './support';
import { installFakeSpeech } from './fakeSpeech';
import { addBilingual, EN, FR, noHorizontalScroll } from './bilingual-helpers';

/**
 * Bilingual reading, release refinements (v0.3): text and translation shown or
 * hidden independently, immersion defaults, layout, uncertain rows, and
 * corrections that survive edits.
 */

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

const translation = (page: Page) => page.getByTestId('translation');
const textToggle = (page: Page) => page.getByTestId('toggle-text');
const trToggle = (page: Page) => page.getByTestId('toggle-translation');
const sentence = (page: Page) => page.getByTestId('current-sentence');

test('text and translation are shown or hidden independently: all four combinations', async ({ page }) => {
  await addBilingual(page);
  // 1. Both shown (default).
  await expect(textToggle(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(trToggle(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(sentence(page)).not.toHaveClass(/hidden-text/);
  await expect(translation(page)).toContainText(EN[0]);
  // 2. Text only.
  await trToggle(page).click();
  await expect(translation(page)).toHaveCount(0);
  await expect(sentence(page)).not.toHaveClass(/hidden-text/);
  // 3. Neither (listening): a new immersion hides the translation too, by default.
  await trToggle(page).click();
  await textToggle(page).click();
  await expect(textToggle(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(sentence(page)).toHaveClass(/hidden-text/);
  await expect(translation(page)).toHaveCount(0);
  await expect(trToggle(page)).toHaveAttribute('aria-pressed', 'false');
  // A one-segment peek at the translation, and at the text.
  await page.getByTestId('reveal-translation').click();
  await expect(translation(page)).toContainText(EN[0]);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(translation(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Previous segment' }).click();
  // 4. Translation only (reverse translation): chosen explicitly, then remembered.
  await trToggle(page).click();
  await expect(translation(page)).toContainText(EN[0]);
  await expect(sentence(page)).toHaveClass(/hidden-text/);
  await page.getByRole('button', { name: 'Reveal text' }).click();
  await expect(sentence(page)).not.toHaveClass(/hidden-text/);
  await page.reload();
  await expect(sentence(page)).toHaveClass(/hidden-text/);
  await expect(translation(page)).toContainText(EN[0]);
  // Showing the text again restores the normal choice (translation shown).
  await textToggle(page).click();
  await expect(sentence(page)).not.toHaveClass(/hidden-text/);
  await expect(translation(page)).toContainText(EN[0]);
  // The T key switches the translation of the current view.
  await page.keyboard.press('t');
  await expect(translation(page)).toHaveCount(0);
});

test('listen mode: reverse translation hides only the practice text', async ({ page }) => {
  await addBilingual(page);
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await textToggle(page).click();
  // Immersion default: everything hidden.
  await expect(page.locator('.reader')).toHaveClass(/hidden-text/);
  await expect(page.getByTestId('reader-translation')).toHaveCount(0);
  await trToggle(page).click();
  await expect(page.getByTestId('reader-translation')).toHaveCount(2);
  await expect(page.locator('.reader')).not.toHaveClass(/hidden-text/);
  await expect(page.locator('.reader .bi-row > p').first()).toHaveClass(/hidden-text/);
  await expect(page.locator('.reader .bi-row > p').first()).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('reader-translation').first()).not.toHaveClass(/hidden-text/);
});

test('the guided routine controls the text, so the Text switch is disabled during it', async ({ page }) => {
  await addBilingual(page);
  await page.getByRole('button', { name: /Guided/ }).first().click();
  await page.getByRole('button', { name: 'Start routine' }).click();
  await expect(textToggle(page)).toBeDisabled();
  await expect(trToggle(page)).toBeEnabled();
});

test('layout on large screens: beside or below the practice text; phones always below', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await addBilingual(page);
  const box = async (loc: ReturnType<Page['locator']>) => (await loc.boundingBox())!;
  // Beside (default).
  let s = await box(sentence(page));
  let t = await box(translation(page));
  expect(t.x).toBeGreaterThan(s.x + s.width - 5);
  // Below, chosen in Settings.
  await page.goto('./#/settings');
  await page.getByTestId('translation-layout').selectOption('stacked');
  await page.goBack();
  s = await box(sentence(page));
  t = await box(translation(page));
  expect(t.y).toBeGreaterThan(s.y + s.height - 5);
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  const p = await box(page.locator('.bi-row > p').first());
  const r = await box(page.getByTestId('reader-translation').first());
  expect(r.y).toBeGreaterThan(p.y + p.height - 5);
  await noHorizontalScroll(page);
});

test('uncertain rows are labelled and link to the alignment check; checked rows are not', async ({ page }) => {
  const id = await addBilingual(page);
  // Sentence 2 belongs to a 2–1 row: approximate.
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(translation(page)).toHaveAttribute('data-status', 'approximate');
  await expect(translation(page)).toContainText('Approximate match');
  await expect(translation(page)).toContainText('Translation:'.replace(':', ' (approximate match):'));
  await translation(page).getByRole('link', { name: 'Check alignment' }).click();
  await expect(page).toHaveURL(new RegExp(`#/align/${id}`));
  const rows = page.getByTestId('align-row');
  await expect(rows.nth(1)).toHaveAttribute('data-status', 'approximate');
  // Confirming the alignment as it is marks every row as checked.
  await page.getByTestId('save-alignment').first().click();
  await expect(rows.nth(1)).toHaveAttribute('data-status', 'confirmed');
  await expect(page.getByRole('button', { name: /To check \(0\)/ })).toBeVisible();
  await page.goto(`./#/practice/${id}`);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(translation(page)).toHaveAttribute('data-status', 'confirmed');
  await expect(translation(page)).not.toContainText('Approximate match');
});

test('a corrected alignment survives edits to the texts, unit changes and reopening', async ({ page }) => {
  const id = await addBilingual(page);
  // Correct: split row 2, so French sentence 3 has no translation.
  await page.goto(`./#/align/${id}`);
  await page.getByTestId('align-row').nth(1).getByRole('button', { name: 'Split' }).click();
  await page.getByTestId('save-alignment').first().click();
  // Edit the practice text in another paragraph.
  await page.goto(`./#/doc/${id}`);
  const text = page.getByTestId('doc-text');
  await text.fill((await text.inputValue()).replace('sur la place', 'sur la grande place'));
  await expect(page.getByTestId('alignment-summary')).toContainText('your corrections are kept where the sentences are unchanged');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByTestId('alignment-note')).toContainText('Your alignment corrections were kept');
  // Reopen: the correction is still used.
  await page.goto(`./#/practice/${id}`);
  await expect(sentence(page)).toHaveText(FR[0]);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(sentence(page)).toHaveText(FR[2]);
  await expect(page.getByText('No translation is aligned with this part.')).toBeVisible();
  // Phrases, then back: same place, same corrected translation.
  await page.getByTestId('level-phrase').click();
  await expect(page.getByText('No translation is aligned with this part.')).toBeVisible();
  await page.getByTestId('level-sentence').click();
  await expect(sentence(page)).toHaveText(FR[2]);
  await page.waitForTimeout(600); // the position is saved 300 ms after a change
  await page.reload();
  await expect(sentence(page)).toHaveText(FR[2]);
  await expect(page.getByText('No translation is aligned with this part.')).toBeVisible();
  // The alignment page: the row of the edited sentence is aligned again and not checked; the others are the learner's.
  await page.goto(`./#/align/${id}`);
  const rows = page.getByTestId('align-row');
  await expect(rows).toHaveCount(5);
  for (const i of [0, 1, 2, 4]) await expect(rows.nth(i)).toHaveAttribute('data-status', 'confirmed');
  await expect(rows.nth(3)).not.toHaveAttribute('data-status', 'confirmed');
  await expect(rows.nth(3)).toContainText('sur la grande place');
});

test('a long text with many chapters: alignment per chapter, navigation and the translation of the last chapter', async ({ page }) => {
  const chapters = 30;
  const fr = Array.from({ length: chapters }, (_, i) => `# Chapitre ${i + 1}\n\n${FR.slice(0, 3).join(' ')} Chapitre numéro ${i + 1}.\n\n${FR.slice(3).join(' ')}`).join('\n\n');
  const en = Array.from({ length: chapters }, (_, i) => `# Chapter ${i + 1}\n\n${EN.slice(0, 2).join(' ')} Chapter number ${i + 1}.\n\n${EN.slice(2).join(' ')}`).join('\n\n');
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Title').fill('Long bilingual');
  await page.getByTestId('paste-text').fill(fr);
  await page.getByTestId('add-translation').click();
  await page.getByTestId('translation-text').fill(en);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Language and accent to practise').selectOption('fr-FR');
  await page.getByLabel('Translation language').selectOption('en-GB');
  await expect(page.getByTestId('alignment-summary')).toContainText(`${chapters * 6} practice sentences · ${chapters * 5} translation sentences`);
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('position')).toHaveText(`1 / ${chapters * 6}`);
  await page.getByRole('combobox', { name: 'Chapter', exact: true }).selectOption({ label: `Chapitre ${chapters}` });
  await expect(page.getByTestId('position')).toHaveText(`${(chapters - 1) * 6 + 1} / ${chapters * 6}`);
  await expect(sentence(page)).toHaveText(FR[0]);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await page.getByRole('button', { name: 'Next segment' }).click();
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(sentence(page)).toHaveText(`Chapitre numéro ${chapters}.`);
  await expect(translation(page).locator('p')).toHaveText(`Chapter number ${chapters}.`);
});

test('restoring a backup with a damaged translation warns and keeps the text', async ({ page }) => {
  await page.goto('./#/settings');
  const file = test.info().outputPath('damaged.json');
  writeFileSync(
    file,
    JSON.stringify({
      app: 'imitatio',
      version: 3,
      exportedAt: '',
      docs: [{ id: 'dmg', title: 'Damaged', text: FR.join(' '), lang: 'fr-FR', source: { kind: 'paste' }, translation: { lang: 'en-GB', text: 42 }, createdAt: 1, updatedAt: 1 }],
      progress: [],
      daily: [],
    }),
  );
  await page.getByLabel('Backup file to restore').setInputFiles(file);
  await expect(page.getByText(/1 translation was damaged in the backup file and left out/)).toBeVisible();
  await page.goto('./#/practice/dmg');
  await expect(sentence(page)).toHaveText(FR[0]);
  await expect(trToggle(page)).toHaveCount(0);
});

test('translations in other writing systems: right-to-left Arabic, one sentence per line', async ({ page }) => {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Title').fill('RTL');
  await page.getByTestId('paste-text').fill(FR.slice(0, 2).join(' '));
  await page.getByTestId('add-translation').click();
  await page.getByLabel('Translation language').selectOption('ar');
  await page.getByTestId('translation-text').fill('أذهب إلى السوق صباح يوم السبت مع جارتي.\nنشتري الخضار والجبن.');
  await expect(page.getByTestId('translation-text')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Language and accent to practise').selectOption('fr-FR');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(translation(page).locator('p')).toHaveAttribute('dir', 'rtl');
  await expect(translation(page).locator('p')).toHaveAttribute('lang', 'ar');
  await expect(translation(page).locator('p')).toHaveText('أذهب إلى السوق صباح يوم السبت مع جارتي.');
  // Thai suggests one sentence per line.
  const id = page.url().split('/practice/')[1];
  await page.goto(`./#/doc/${id}`);
  await page.getByLabel('Translation language').selectOption('th');
  await expect(page.getByTestId('split-lines')).toBeChecked();
});
