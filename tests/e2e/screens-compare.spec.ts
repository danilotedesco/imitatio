import { devices } from '@playwright/test';
import { test, type Page } from './support';
import { installFakeSpeech } from './fakeSpeech';

/**
 * Not an assertion suite: captures the main screens at desktop and phone sizes for
 * visual before/after review. Run on demand:
 *   SCREENSHOTS=docs/screenshots/after npx playwright test screens-compare --project desktop
 * The same steps run on older builds, so the two sets can be compared side by side.
 */
test.skip(!process.env.SCREENSHOTS, 'screenshots only on demand');
test.setTimeout(240_000);

const SEED = [
  {
    id: 'shot-fr',
    title: 'Le marché du samedi',
    lang: 'fr-FR',
    text: "Le samedi matin, je vais au marché avec ma voisine. Nous achetons des légumes, du fromage et un peu de pain frais. Les marchands nous saluent toujours avec le sourire.\n\nAprès les courses, nous prenons un café sur la place. C'est mon moment préféré de la semaine.",
    translation: {
      lang: 'en-GB',
      text: 'On Saturday mornings I go to the market with my neighbour. We buy vegetables, cheese and some fresh bread. The stallholders always greet us with a smile.\n\nAfter the shopping, we have a coffee in the square. It is my favourite moment of the week.',
    },
  },
  { id: 'shot-pt', title: 'Um domingo tranquilo', lang: 'pt-BR', text: 'No domingo, gosto de acordar sem pressa. Faço um café forte e abro a janela da sala. Depois, ligo para a minha mãe e conversamos um pouco.' },
  { id: 'shot-en', title: 'Catching the train', lang: 'en-GB', text: 'I nearly missed the train this morning. The platform was crowded, and the announcement was rather hard to hear. Fortunately, a kind gentleman pointed me in the right direction.' },
];

async function seed(page: Page) {
  await installFakeSpeech(page, 60);
  await page.goto('./#/');
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  await page.evaluate(async (docs) => {
    const db: IDBDatabase = await new Promise((res, rej) => {
      const r = indexedDB.open('imitatio');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('docs', 'readwrite');
    docs.forEach((d, i) => tx.objectStore('docs').put({ ...d, source: { kind: 'paste' }, createdAt: Date.now() - i * 1000, updatedAt: Date.now() - i * 1000 }));
    await new Promise((res) => (tx.oncomplete = res));
    db.close();
    localStorage.setItem('imitatio.settings.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('imitatio.settings.v1') ?? '{}'), lastDocId: 'shot-fr', introSeen: true }));
  }, SEED);
  await page.reload();
}

async function capture(page: Page, prefix: string) {
  const dir = process.env.SCREENSHOTS!;
  const shot = async (name: string, fullPage = false) => {
    await page.waitForTimeout(350); // let the page's fade-in finish
    await page.screenshot({ path: `${dir}/${prefix}-${name}.png`, fullPage });
  };
  await seed(page);
  await page.goto('./#/');
  await page.waitForTimeout(300);
  await shot('home');
  await page.goto('./#/library');
  await page.getByTestId('doc-item').first().waitFor();
  await shot('library');
  await page.goto('./#/import?tab=paste');
  await shot('import');
  await page.goto('./#/practice');
  await page.getByRole('button', { name: 'Repeat', exact: true }).click();
  await page.getByTestId('play').click();
  await page.locator('.phase', { hasText: 'Your turn' }).waitFor();
  await page.waitForTimeout(400);
  await shot('practice-repeat');
  await page.getByTestId('play').click();
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.getByTestId('play').click();
  await page.waitForTimeout(900);
  await shot('practice-listen');
  await page.getByTestId('play').click();
  await page.goto('./#/progress');
  await shot('progress');
  await page.goto('./#/settings');
  await shot('settings');
  for (const theme of ['Dark', 'Sepia']) {
    await page.goto('./#/settings');
    await page.getByRole('button', { name: theme, exact: true }).click();
    await page.goto('./#/practice');
    await page.getByRole('button', { name: 'Repeat', exact: true }).click();
    await page.getByTestId('play').click();
    await page.locator('.phase', { hasText: 'Your turn' }).waitFor();
    await page.waitForTimeout(300);
    await shot(`practice-${theme.toLowerCase()}`);
    await page.getByTestId('play').click();
    await page.goto('./#/library');
    await page.getByTestId('doc-item').first().waitFor();
    await shot(`library-${theme.toLowerCase()}`);
  }
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  // Screens that exist from v0.3 only.
  await page.goto('./#/practice/shot-fr');
  if ((await page.getByTestId('toggle-translation').count()) > 0) {
    await page.getByRole('button', { name: 'Repeat', exact: true }).click();
    await page.getByTestId('level-phrase').click();
    await page.getByTestId('level-sentence').click();
    await page.getByRole('button', { name: 'Next segment' }).click();
    await shot('practice-bilingual-paused');
    await page.getByRole('button', { name: 'Listen', exact: true }).click();
    await shot('practice-bilingual-listen');
    await page.goto('./#/import?tab=paste');
    await page.getByLabel('Title').fill('Le marché du samedi');
    await page.getByTestId('paste-text').fill(SEED[0].text);
    await page.getByTestId('add-translation').click();
    await page.getByTestId('translation-text').fill(SEED[0].translation!.text);
    await shot('import-bilingual', true);
    await page.goto('./#/align/shot-fr');
    await page.getByTestId('align-row').first().waitFor();
    await shot('align');
    // From the release refinements: reverse translation (text hidden, translation shown) and the stacked layout.
    if ((await page.goto('./#/practice/shot-fr'), await page.getByTestId('toggle-text').count()) > 0) {
      await page.getByRole('button', { name: 'Repeat', exact: true }).click();
      await page.getByTestId('toggle-text').click();
      await page.getByTestId('toggle-translation').click();
      await shot('practice-bilingual-reverse');
      await page.getByTestId('toggle-text').click();
      await page.goto('./#/settings');
      await page.getByTestId('translation-layout').selectOption('stacked');
      await page.goto('./#/practice/shot-fr');
      await page.getByTestId('translation').waitFor();
      await shot('practice-bilingual-stacked');
      await page.goto('./#/settings');
      await page.getByTestId('translation-layout').selectOption('side');
    }
    for (const theme of ['Dark', 'Sepia']) {
      await page.goto('./#/settings');
      await page.getByRole('button', { name: theme, exact: true }).click();
      await page.goto('./#/practice/shot-fr');
      await page.getByRole('button', { name: 'Repeat', exact: true }).click();
      await page.getByTestId('play').click();
      await page.locator('.phase', { hasText: 'Your turn' }).waitFor();
      await page.waitForTimeout(300);
      await shot(`practice-bilingual-${theme.toLowerCase()}`);
      await page.getByTestId('play').click();
    }
    await page.goto('./#/settings');
    await page.getByRole('button', { name: 'Light', exact: true }).click();
  }
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 860 } });
  test('capture desktop screens', async ({ page }) => capture(page, 'desktop'));
});

test.describe('phone', () => {
  const { defaultBrowserType: _ignored, ...pixel } = devices['Pixel 7'];
  test.use(pixel);
  test('capture phone screens', async ({ page }) => capture(page, 'phone'));
});
