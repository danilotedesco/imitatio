import { expect, test } from '@playwright/test';
import { installFakeSpeech, TEXT } from './fakeSpeech';

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

test('mobile layout: bottom navigation, no horizontal overflow, practice controls reachable', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  const nav = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
  const vp = page.viewportSize()!;
  expect(nav!.y + nav!.height).toBeGreaterThan(vp.height - 5); // pinned to the bottom
  await page.screenshot({ path: 'test-results/screens/mobile-home.png', fullPage: true });

  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Text').fill(TEXT);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('current-sentence')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const play = await page.getByTestId('play').boundingBox();
  expect(play!.y + play!.height).toBeLessThan(vp.height); // above the fold
  await page.getByTestId('play').tap();
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 5000 });
  await page.screenshot({ path: 'test-results/screens/mobile-practice.png' });
});

test('works offline after the first visit (service worker)', async ({ page, context }) => {
  await page.goto('./#/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await page.goto('./#/import?tab=file');
  await page.getByTestId('file-input').setInputFiles(`${process.cwd()}/tests/fixtures/sample.pdf`);
  await expect(page.getByRole('heading', { name: 'Review text' })).toBeVisible({ timeout: 20000 });
  await context.setOffline(false);
});
