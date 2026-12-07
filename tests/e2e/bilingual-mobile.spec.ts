import { expect, setNetwork, test } from './support';
import { installFakeSpeech } from './fakeSpeech';
import { addBilingual, EN, noHorizontalScroll } from './bilingual-helpers';

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

test('phone: bilingual practice, unit control and alignment editor fit without horizontal scrolling', async ({ page }) => {
  await page.goto('./#/import?tab=paste');
  await noHorizontalScroll(page);
  const id = await addBilingual(page);
  await expect(page.getByTestId('translation')).toContainText(EN[0]);
  await noHorizontalScroll(page);
  // Each unit button is large enough to tap (at least 44 × 32 CSS px) and all three are on screen.
  const vp = page.viewportSize()!;
  for (const lv of ['phrase', 'sentence', 'paragraph']) {
    const b = (await page.getByTestId(`level-${lv}`).boundingBox())!;
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(32);
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
  }
  // The Text and Translation switches share the row and are 44 px targets.
  for (const t of ['toggle-text', 'toggle-translation']) {
    const b = (await page.getByTestId(t).boundingBox())!;
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(40);
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
  }
  // Reverse translation on a phone: text hidden, translation shown, countdown still above the dock.
  await page.getByTestId('toggle-text').tap();
  await page.getByTestId('toggle-translation').tap();
  await expect(page.getByTestId('translation')).toContainText(EN[0]);
  await expect(page.getByTestId('current-sentence')).toHaveClass(/hidden-text/);
  await page.getByTestId('toggle-text').tap();
  // From the top of the page: on short phones the countdown is scrolled into view when the turn starts.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByTestId('play').tap();
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 8000 });
  await expect
    .poll(async () => {
      const [cd, dock] = await Promise.all([page.locator('.countdown').boundingBox(), page.locator('.dock').boundingBox()]);
      return cd!.y + cd!.height - dock!.y;
    })
    .toBeLessThanOrEqual(1);
  await page.getByTestId('play').tap();
  await page.getByTestId('level-phrase').tap();
  await expect(page.getByTestId('level-phrase')).toHaveAttribute('aria-checked', 'true');
  // Listen mode stacks the translation under each paragraph on a phone.
  await page.getByRole('button', { name: 'Listen', exact: true }).tap();
  const [p, r] = await Promise.all([page.locator('.bi-row > p').first().boundingBox(), page.getByTestId('reader-translation').first().boundingBox()]);
  expect(r!.y).toBeGreaterThan(p!.y + p!.height - 1);
  await noHorizontalScroll(page);
  await page.goto(`./#/align/${id}`);
  await expect(page.getByTestId('align-row')).toHaveCount(4);
  await noHorizontalScroll(page);
  await page.goto(`./#/doc/${id}`);
  await noHorizontalScroll(page);
});

test.describe('offline', () => {
  test.use({ persistentContext: false });
  test('bilingual practice works offline after the first visit', async ({ page, context, offlineSwitch }) => {
    await page.goto('./#/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await setNetwork(context, offlineSwitch, false);
    await page.reload();
    const id = await addBilingual(page);
    await page.reload();
    await expect(page.getByTestId('translation')).toContainText(EN[0]);
    await page.goto(`./#/align/${id}`);
    await expect(page.getByTestId('align-row')).toHaveCount(4);
    await page.goto(`./#/practice/${id}`);
    await page.getByTestId('play').tap();
    await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 8000 });
    await setNetwork(context, offlineSwitch, true);
  });
});
