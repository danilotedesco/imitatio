import { expect, test } from './support';
import { installFakeSpeech, TEXT } from './fakeSpeech';

/**
 * Runs only in the cross-engine "webkit-private" project: WebKit in an ephemeral
 * session, which (like Safari Private Browsing) refuses to store audio in
 * IndexedDB. These tests use that real refusal; they are not run in Chrome,
 * whose private windows can store audio.
 */
test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

function wav(seconds = 2, rate = 8000): Buffer {
  const n = seconds * rate;
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((i / rate) * 2 * Math.PI * 220) * 8000), 44 + i * 2);
  return b;
}

test('private session: importing audio is refused with an explanation and leaves nothing behind', async ({ page }) => {
  await page.goto('./#/import?tab=file');
  await page.getByTestId('file-input').setInputFiles({ name: 'speaker.wav', mimeType: 'audio/wav', buffer: wav() });
  await expect(page.getByText(/cannot store audio files \(private browsing does not allow it\)/)).toBeVisible({ timeout: 10_000 });
  await page.goto('./#/library');
  await expect(page.getByText('Your library is empty.')).toBeVisible();
});

test('private session: a recording is kept for the page and the learner is told it was not saved', async ({ page }) => {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Title').fill('Private test');
  await page.getByLabel('Text').fill(TEXT);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Language and accent to practise').selectOption('en-US');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await page.getByRole('button', { name: 'Record attempt' }).click();
  await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await expect(page.getByText(/could not be saved on this device/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'My recording' })).toBeEnabled();
});
