import { expect, type Page } from './support';

/**
 * A French practice text and an English translation that groups sentences
 * differently: the translator joined the 2nd and 3rd French sentences.
 *   paragraph 1: FR 3 sentences ↔ EN 2 sentences  (rows 1–1, 2–1)
 *   paragraph 2: FR 2 sentences ↔ EN 2 sentences  (rows 1–1, 1–1)
 */
export const FR = [
  'Le samedi matin, je vais au marché avec ma voisine.',
  'Nous achetons des légumes et du fromage.',
  'Les marchands nous saluent toujours avec le sourire.',
  'Après les courses, nous prenons un café sur la place.',
  "C'est mon moment préféré de la semaine.",
];
export const EN = [
  'On Saturday mornings I go to the market with my neighbour.',
  'We buy vegetables and cheese, and the stallholders always greet us with a smile.',
  'After the shopping, we have a coffee in the square.',
  'It is my favourite moment of the week.',
];
export const FR_TEXT = `${FR.slice(0, 3).join(' ')}\n\n${FR.slice(3).join(' ')}`;
export const EN_TEXT = `${EN.slice(0, 2).join(' ')}\n\n${EN.slice(2).join(' ')}`;

type Spoken = { text: string; lang: string }[];
export const spoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: Spoken }).__spoken);

/** Adds the bilingual text through Add to library → Review, and opens Practice. Returns the document id. */
export async function addBilingual(page: Page, title = 'Le marché') {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Title').fill(title);
  await page.getByTestId('paste-text').fill(FR_TEXT);
  await page.getByTestId('add-translation').click();
  await page.getByTestId('translation-text').fill(EN_TEXT);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Review text' })).toBeVisible();
  await page.getByLabel('Language and accent to practise').selectOption('fr-FR');
  await page.getByLabel('Translation language').selectOption('en-GB');
  await expect(page.getByTestId('alignment-summary')).toContainText('5 practice sentences · 4 translation sentences');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('position')).toHaveText('1 / 5');
  return page.url().split('/practice/')[1];
}

export async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}
