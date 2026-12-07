import { expect, test } from './support';
import { strToU8, zipSync } from 'fflate';
import { installFakeSpeech } from './fakeSpeech';

const fixture = (n: string) => `${process.cwd()}/tests/fixtures/${n}`;

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
  await page.goto('./#/import?tab=file');
});

test('imports a PDF with clean-up options', async ({ page }) => {
  await page.getByTestId('file-input').setInputFiles(fixture('sample.pdf'));
  await expect(page.getByRole('heading', { name: 'Review text' })).toBeVisible({ timeout: 20000 });
  const text = page.getByTestId('doc-text');
  await expect(text).toContainText('Shadowing is a technique');
  await expect(text).toContainText('[1]');
  await page.getByLabel(/Remove citation markers/).check();
  await expect(text).not.toContainText('[1]');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('current-sentence')).toBeVisible();
});

test('imports a Word document with chapters', async ({ page }) => {
  await page.getByTestId('file-input').setInputFiles(fixture('sample.docx'));
  await expect(page.getByTestId('doc-text')).toContainText('# Capítulo Um');
  // Portuguese is detected automatically (user can change it).
  await expect(page.getByLabel('Language and accent to practise')).toHaveValue('pt-BR');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByLabel('Chapter')).toBeVisible();
  await expect(page.getByTestId('current-sentence')).toHaveText('O Dr. Silva chegou cedo.');
});

test('imports an EPUB', async ({ page }) => {
  const epub = zipSync({
    mimetype: strToU8('application/epub+zip'),
    'META-INF/container.xml': strToU8('<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
    'content.opf': strToU8('<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Piccolo libro</dc:title></metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>'),
    'c1.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Capitolo</h1><p>Il gatto è sul tavolo. Non vuole scendere per questo.</p></body></html>'),
  });
  await page.getByTestId('file-input').setInputFiles({ name: 'libro.epub', mimeType: 'application/epub+zip', buffer: Buffer.from(epub) });
  await expect(page.getByLabel('Title')).toHaveValue('Piccolo libro');
  await expect(page.getByLabel('Language and accent to practise')).toHaveValue('it-IT');
});

test('imports the original CSV flashcard format as prompt/response pairs', async ({ page }) => {
  await page.getByTestId('file-input').setInputFiles(fixture('sample.csv'));
  await expect(page.getByTestId('doc-text')).toContainText('puella || girl');
  await page.getByLabel('Language and accent to practise').selectOption('la');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('current-sentence')).toHaveText('amo, amare, amavi, amatum');
  await expect(page.locator('.prompt-text')).toHaveText('to love');
  // Latin uses an Italian voice, and the app says so.
  await page.getByRole('button', { name: /Settings/ }).click();
  await expect(page.getByText(/it is not the Classical \(restored\) pronunciation/).first()).toBeVisible();
});

test('rejects unsupported and broken files with a readable error', async ({ page }) => {
  await page.getByTestId('file-input').setInputFiles({ name: 'old.doc', mimeType: 'application/msword', buffer: Buffer.from('xx') });
  await expect(page.getByRole('alert')).toContainText('Unsupported file type');
  await page.getByTestId('file-input').setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf') });
  await expect(page.getByRole('alert')).toContainText('could not be opened', { timeout: 15000 });
});
