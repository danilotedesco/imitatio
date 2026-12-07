import { expect, setNetwork, test } from './support';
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

// Offline needs the service worker's Cache Storage. In Playwright's WebKit 18 build on macOS 12, a
// persistent profile silently drops every Cache Storage write (VALIDATION_REPORT §00.2, X-06), so these
// tests run in an ordinary (ephemeral) context in every engine. They do not need stored audio.
test.describe('offline', () => {
  test.use({ persistentContext: false });
  test('works offline after the first visit (service worker)', async ({ page, context, offlineSwitch }) => {
    await page.goto('./#/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await setNetwork(context, offlineSwitch, false);
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await page.goto('./#/import?tab=file');
    await page.getByTestId('file-input').setInputFiles(`${process.cwd()}/tests/fixtures/sample.pdf`);
    await expect(page.getByRole('heading', { name: 'Review text' })).toBeVisible({ timeout: 20000 });
    await setNetwork(context, offlineSwitch, true);
  });
});
