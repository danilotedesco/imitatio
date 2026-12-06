import { expect, test, type Page } from '@playwright/test';
import { installFakeSpeech, TEXT } from './fakeSpeech';

/** v0.2 screens on a phone viewport (Pixel 7): nothing may scroll horizontally. */
async function fits(page: Page, name: string) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(r.sw, `${name} overflows horizontally`).toBeLessThanOrEqual(r.cw);
}

test('new screens fit a phone without horizontal scrolling', async ({ page }) => {
  await installFakeSpeech(page);
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Text').fill(TEXT);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Language and accent to practise').selectOption('en-US');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await page.getByRole('button', { name: 'Needs practice' }).click();
  await fits(page, 'practice');
  // A short session so Progress has a sessions table.
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.getByTestId('play').click();
  await expect(page.getByTestId('position')).toHaveText('3 / 5', { timeout: 15_000 });
  await page.getByTestId('play').click();
  await page.getByRole('button', { name: 'Guided', exact: true }).click();
  await fits(page, 'guided setup');
  await page.getByRole('button', { name: 'Start routine' }).click();
  await fits(page, 'guided routine');
  for (const r of ['review', 'about', 'progress', 'settings', '']) {
    await page.goto(`./#/${r}`);
    await expect(page.locator('h1').first()).toBeVisible();
    await fits(page, r || 'home');
  }
  await page.goto('./#/progress');
  await expect(page.getByRole('heading', { name: 'Recent sessions' })).toBeVisible();
});
