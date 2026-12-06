import { test } from '@playwright/test';
import { installFakeSpeech } from './fakeSpeech';

// Not an assertion suite: captures screenshots for visual review (SCREENSHOTS=1).
test.skip(!process.env.SCREENSHOTS, 'screenshots only on demand');

test('capture screens', async ({ page }) => {
  await installFakeSpeech(page, 60);
  const dir = process.env.SCREENSHOTS!;
  await page.goto('./#/');
  await page.screenshot({ path: `${dir}/home-empty.png` });
  await page.getByLabel(/try a short sample/).selectOption('en-GB');
  await page.getByRole('button', { name: 'Open sample' }).click();
  await page.getByTestId('play').click();
  await page.locator('.phase', { hasText: 'Your turn' }).waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/practice-repeat.png` });
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.screenshot({ path: `${dir}/practice-settings.png`, fullPage: true });
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.evaluate(() => localStorage.setItem('x', '1'));
  await page.getByTestId('play').click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${dir}/practice-listen.png` });
  for (const theme of ['Dark', 'Sepia']) {
    await page.goto('./#/settings');
    await page.getByRole('button', { name: theme, exact: true }).click();
    await page.goto('./#/practice');
    await page.getByRole('button', { name: 'Repeat', exact: true }).click();
    await page.getByTestId('play').click();
    await page.locator('.phase', { hasText: 'Your turn' }).waitFor();
    await page.screenshot({ path: `${dir}/practice-${theme.toLowerCase()}.png` });
  }
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.goto('./#/');
  await page.screenshot({ path: `${dir}/home.png` });
  await page.goto('./#/library');
  await page.screenshot({ path: `${dir}/library.png` });
  await page.goto('./#/progress');
  await page.screenshot({ path: `${dir}/progress.png` });
  await page.goto('./#/settings');
  await page.screenshot({ path: `${dir}/settings.png`, fullPage: true });
  await page.goto('./#/import?tab=file');
  await page.getByTestId('file-input').setInputFiles(`${process.cwd()}/tests/fixtures/sample.pdf`);
  await page.getByRole('heading', { name: 'Review text' }).waitFor();
  await page.screenshot({ path: `${dir}/import-review.png`, fullPage: true });
});
