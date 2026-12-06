import { expect, test, type Page } from '@playwright/test';
import { installFakeSpeech, TEXT } from './fakeSpeech';

async function addText(page: Page, title = 'Test text', text = TEXT) {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Text').fill(text);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Review text' })).toBeVisible();
  await page.getByLabel('Language and accent to practise').selectOption('en-US');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('position')).toHaveText('1 / 5');
}

type Spoken = { text: string; start: number; end?: number; cancelled?: boolean; rate: number }[];
const spoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: Spoken }).__spoken);

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

test('paste text, segment it and see the first sentence', async ({ page }) => {
  await addText(page);
  await expect(page.getByTestId('current-sentence')).toHaveText('The first sentence is short.');
  await page.getByRole('button', { name: 'Next segment' }).click();
  // Abbreviation "Dr." does not split the sentence.
  await expect(page.getByTestId('current-sentence')).toHaveText('Dr. Smith wrote the second sentence carefully.');
});

test('listen-and-repeat: plays, waits for audio length × multiplier with a visible countdown, then advances', async ({ page }) => {
  await addText(page);
  await page.getByTestId('play').click();
  await expect(page.locator('.phase')).toContainText('Listen');
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 5000 });
  await expect(page.getByTestId('countdown')).toBeVisible();
  const s = await spoken(page);
  const audioMs = s[0].end! - s[0].start;
  // Defaults: proportional, 1.5×, min 1.5 s.
  const expectedWait = Math.max(1500, audioMs * 1.5);
  const waitStart = Date.now();
  await expect(page.getByTestId('position')).toHaveText('2 / 5', { timeout: 10000 });
  const waited = Date.now() - waitStart;
  expect(waited).toBeGreaterThan(expectedWait - 400);
  expect(waited).toBeLessThan(expectedWait + 1500);
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThanOrEqual(2);
  expect((await spoken(page))[1].text).toBe('Dr. Smith wrote the second sentence carefully.');
});

test('pause during the countdown keeps remaining time; resume continues', async ({ page }) => {
  await addText(page);
  await page.goto(page.url()); // fresh engine
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByLabel('Pause length').selectOption('fixed');
  await page.getByLabel('Seconds', { exact: true }).fill('6');
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByTestId('play').click();
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 5000 });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('.phase')).toContainText('Paused');
  const frozen = await page.getByTestId('countdown').textContent();
  await page.waitForTimeout(2000);
  expect(await page.getByTestId('countdown').textContent()).toBe(frozen);
  expect(Number(frozen)).toBeGreaterThanOrEqual(4);
  await expect(page.getByTestId('position')).toHaveText('1 / 5');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByTestId('position')).toHaveText('2 / 5', { timeout: 7000 });
  // Only one playback of the first sentence: resuming a countdown does not replay audio.
  expect((await spoken(page)).filter((x) => x.text === 'The first sentence is short.' && !x.cancelled)).toHaveLength(1);
});

test('manual pause length waits for Continue / Enter', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByLabel('Pause length').selectOption('manual');
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByTestId('play').click();
  await expect(page.getByRole('button', { name: /Continue/ })).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('position')).toHaveText('1 / 5');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('position')).toHaveText('2 / 5');
});

test('repetitions: each segment is played the configured number of times', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByLabel('Plays per segment').fill('2');
  await page.getByLabel('Pause length').selectOption('fixed');
  await page.getByLabel('Seconds', { exact: true }).fill('0.5');
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByTestId('play').click();
  await expect(page.getByTestId('position')).toHaveText('2 / 5', { timeout: 10000 });
  expect((await spoken(page)).filter((x) => x.text === 'The first sentence is short.' && !x.cancelled)).toHaveLength(2);
});

test('progress and position survive a reload', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(page.getByTestId('position')).toHaveText('3 / 5');
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId('position')).toHaveText('3 / 5');
  await page.goto('./#/');
  await expect(page.getByText('Continue practice')).toBeVisible();
});

test('listen mode reads continuously and highlights the current sentence', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.getByTestId('play').click();
  await expect(page.locator('.seg.current')).toHaveText('The first sentence is short.');
  await expect(page.locator('.seg.current')).toHaveText('Dr. Smith wrote the second sentence carefully.', { timeout: 5000 });
  await expect(page.locator('.countdown')).toHaveCount(0);
  // Chapter navigation.
  await page.getByLabel('Chapter').selectOption({ label: 'Part two' });
  await expect(page.locator('.reader h2')).toHaveText('Part two');
  await expect(page.locator('.seg.current')).toHaveText('A new chapter begins here.');
});

test('speed setting is passed to the speech engine', async ({ page }) => {
  await addText(page);
  await page.getByLabel('Speaking speed').selectOption('0.75');
  await page.getByTestId('play').click();
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
  expect((await spoken(page))[0].rate).toBe(0.75);
});

test('shadowing with recording, then compare with the original', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: 'Shadow', exact: true }).click();
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByLabel(/Record me during/).click();
  await expect(page.getByLabel(/Record me during/)).toBeChecked();
  await page.getByLabel(/Move to the next segment automatically/).uncheck();
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByTestId('play').click();
  await expect(page.locator('.rec')).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole('button', { name: /Continue/ })).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'My recording' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete this recording' }).click();
  await expect(page.getByRole('button', { name: 'My recording' })).toHaveCount(0);
});

test('immersion mode hides the text until revealed', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByLabel(/Hide the text/).check();
  await page.getByRole('button', { name: /Settings/ }).click();
  await expect(page.getByTestId('current-sentence')).toHaveClass(/hidden-text/);
  await page.getByRole('button', { name: 'Reveal text' }).click();
  await expect(page.getByTestId('current-sentence')).not.toHaveClass(/hidden-text/);
});

test('library lists, edits and deletes documents', async ({ page }) => {
  await addText(page, 'Doc to edit');
  await page.goto('./#/library');
  await expect(page.getByTestId('doc-item')).toHaveCount(1);
  await page.getByRole('link', { name: 'Edit Doc to edit' }).click();
  await page.getByLabel('Text').fill('Only one sentence now.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();
  await page.goto('./#/library');
  await expect(page.getByText('0/1 practised')).toBeVisible();
  await page.getByRole('button', { name: 'Delete Doc to edit' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByTestId('doc-item')).toHaveCount(0);
});

test('a missing voice shows a clear message instead of failing silently', async ({ page }) => {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Text').fill('Ich lerne Deutsch. Das ist gut.');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Language and accent to practise').selectOption('de-DE');
  await expect(page.getByText('No German voice is installed on this device.')).toBeVisible();
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await page.getByTestId('play').click();
  await expect(page.getByRole('alert')).toContainText('No voice for German is installed');
});

test('practice statistics are recorded', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByLabel('Pause length').selectOption('fixed');
  await page.getByLabel('Seconds', { exact: true }).fill('0.5');
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByTestId('play').click();
  await expect(page.getByTestId('position')).toHaveText('3 / 5', { timeout: 15000 });
  await page.goto('./#/progress'); // leaving the session flushes statistics
  await expect(page.locator('.stat').filter({ hasText: 'Segments practised' }).locator('.value')).toHaveText(/^[2-9]/);
});
