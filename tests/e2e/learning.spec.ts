import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { installFakeSpeech, TEXT } from './fakeSpeech';

/**
 * End-to-end scenarios for the research-informed features (v0.2).
 * Speech is the deterministic fake engine (not a real voice); the microphone
 * is Chrome's fake capture device. See TESTING.md for what this does and
 * does not show about real devices.
 */

async function addText(page: Page, opts: { title?: string; text?: string; lang?: string } = {}) {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Title').fill(opts.title ?? 'Test text');
  await page.getByLabel('Text').fill(opts.text ?? TEXT);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Review text' })).toBeVisible();
  await page.getByLabel('Language and accent to practise').selectOption(opts.lang ?? 'en-US');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('current-sentence').or(page.locator('.reader'))).toBeVisible();
}

async function openSettingsPanel(page: Page) {
  await page.getByRole('button', { name: /^Settings$/ }).click();
}

const maxQueue = (page: Page) => page.evaluate(() => (window as unknown as { __maxQueue: number }).__maxQueue);

/** Wraps getUserMedia so the test can see whether microphone tracks are still live. */
async function instrumentMic(page: Page, deny = false) {
  await page.addInitScript((deny: boolean) => {
    const w = window as unknown as { __tracks: MediaStreamTrack[]; __micCalls: number; __mediaDevices?: MediaDevices };
    w.__tracks = [];
    w.__micCalls = 0;
    // Keep a reference: WebKit may otherwise collect the MediaDevices object and hand out a
    // new one without this override (observed with Playwright WebKit 18.0).
    w.__mediaDevices = navigator.mediaDevices;
    const orig = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
    if (!orig) return;
    navigator.mediaDevices.getUserMedia = async (c) => {
      w.__micCalls++;
      if (deny) throw new DOMException('denied', 'NotAllowedError');
      const s = await orig(c);
      w.__tracks.push(...s.getTracks());
      return s;
    };
  }, deny);
}
const liveTracks = (page: Page) => page.evaluate(() => (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks.filter((t) => t.readyState === 'live').length);

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

test('countdown: more time, pause, continue while paused', async ({ page }) => {
  await addText(page);
  await openSettingsPanel(page);
  await page.getByLabel('Pause length').selectOption('fixed');
  await page.getByLabel('Seconds', { exact: true }).fill('3');
  await openSettingsPanel(page);
  await page.getByTestId('play').click();
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 5000 });
  await expect(page.getByTestId('live')).toHaveText(/Your turn\. 3 seconds\./);
  await page.getByRole('button', { name: '+5 s' }).click();
  await expect.poll(async () => Number(await page.getByTestId('countdown').textContent())).toBeGreaterThanOrEqual(6);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByTestId('live')).toHaveText('Paused.');
  // Continue while paused skips the rest of the turn and goes on.
  await page.getByRole('button', { name: /Continue/ }).click();
  await expect(page.getByTestId('position')).toHaveText('2 / 5');
  await expect(page.locator('.phase')).toContainText(/Listen to the model|Your turn/);
});

test('switching mode and pressing play repeatedly never starts two playbacks', async ({ page }) => {
  await addText(page);
  const play = page.getByTestId('play');
  await play.click();
  await play.click();
  await play.click();
  await page.getByRole('button', { name: 'Shadow', exact: true }).click();
  await expect(page.locator('.phase')).toContainText(/Speak along now|Get ready/, { timeout: 5000 });
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.getByRole('button', { name: 'Next segment' }).click();
  await page.getByRole('button', { name: 'Next segment' }).click();
  await expect(page.locator('.seg.current')).toHaveText('Here is a third one.');
  await page.waitForTimeout(800);
  expect(await maxQueue(page)).toBeLessThanOrEqual(1);
});

test('guided routine: all eight steps over one paragraph', async ({ page }) => {
  test.setTimeout(120_000);
  await instrumentMic(page);
  await addText(page);
  await page.getByRole('button', { name: 'Guided', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Guided routine' })).toBeVisible();
  await page.getByLabel('Starting point').selectOption('advanced');
  await page.getByLabel('Passage').selectOption('paragraph');
  await page.getByRole('button', { name: 'Start routine' }).click();

  const bar = page.getByRole('region', { name: 'Guided routine' });
  await expect(bar).toContainText('Step 1 of 8: Listen');
  // Step 1 hides the text.
  await expect(page.locator('.reader')).toHaveClass(/hidden-text/);
  const next = (title: RegExp) => bar.getByRole('button', { name: title });
  await next(/Next: Read along/).click({ timeout: 20_000 });
  await expect(page.locator('.reader')).not.toHaveClass(/hidden-text/);
  await next(/Next: Repeat/).click({ timeout: 20_000 });
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 10_000 });
  await next(/Next: Shadow at a comfortable/).click({ timeout: 30_000 });
  await expect(page.locator('.phase')).toContainText(/Get ready|Speak along/, { timeout: 10_000 });
  await next(/Next: Shadow at a more natural/).click({ timeout: 30_000 });
  await next(/Next: Record yourself/).click({ timeout: 30_000 });
  // Step 6: independent recording of the whole passage (fake microphone).
  await page.getByRole('button', { name: 'Start recording' }).click();
  await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible();
  expect(await liveTracks(page)).toBe(1);
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await expect.poll(() => liveTracks(page)).toBe(0); // microphone released
  await next(/Next: Listen back/).click();
  await expect(page.getByRole('button', { name: 'My recording' })).toBeEnabled();
  await page.getByRole('button', { name: 'Done listening' }).click();
  await next(/Next: Mark for review/).click();
  const items = page.locator('.mark-list li');
  await expect(items).toHaveCount(3);
  await items.nth(1).getByRole('button', { name: 'Needs practice' }).click();
  await expect(items.nth(1).getByRole('button', { name: 'Needs practice' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(bar).toContainText('Routine complete.');
  await bar.getByRole('button', { name: 'Finish' }).click();
  await expect(bar).toHaveCount(0);

  await page.goto('./#/progress');
  await expect(page.locator('table').first()).toContainText('guided');
  await page.goto('./#/review');
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.getByTestId('review-item')).toHaveCount(1);
  await expect(page.getByTestId('review-item')).toContainText('Dr. Smith wrote the second sentence carefully.');
});

test('mark a sentence, then complete a scheduled review', async ({ page }) => {
  await addText(page);
  await page.getByRole('button', { name: 'Next segment' }).click();
  await page.getByRole('button', { name: 'Needs practice' }).click();
  await expect(page.getByRole('button', { name: 'Needs practice' })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('./#/review');
  await expect(page.getByText('Nothing is due today.')).toBeVisible(); // first review is tomorrow
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.getByTestId('review-item')).toContainText('due tomorrow');
  await page.getByRole('button', { name: 'Review today' }).click();
  await page.getByRole('button', { name: 'Due', exact: true }).click();
  await expect(page.getByTestId('review-item')).toHaveCount(1);
  await page.goto('./#/');
  await expect(page.getByText('marked segment due for review today')).toBeVisible();

  await page.goto('./#/review');
  await page.getByRole('link', { name: /Practise 1 due/ }).click();
  await expect(page.getByTestId('position')).toHaveText('1 / 1');
  await expect(page.getByTestId('current-sentence')).toHaveText('Dr. Smith wrote the second sentence carefully.');
  await page.getByTestId('play').click();
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 5000 });
  await page.getByRole('button', { name: 'Comfortable', exact: true }).click();
  await expect(page.getByText('You went through all due segments.')).toBeVisible({ timeout: 10_000 });

  await page.goto('./#/review');
  await expect(page.getByText('Nothing is due today.')).toBeVisible();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.getByTestId('review-item')).toContainText('due in 3 days');
  // Remove from the queue.
  await page.getByRole('button', { name: /Remove .* from review/ }).click();
  await expect(page.getByText('No marked segments yet.')).toBeVisible();
});

test('progress separates measured and estimated values; activity export contains no text', async ({ page }) => {
  await addText(page);
  await openSettingsPanel(page);
  await page.getByLabel('Pause length').selectOption('fixed');
  await page.getByLabel('Seconds', { exact: true }).fill('0.5');
  await openSettingsPanel(page);
  await page.getByTestId('play').click();
  await expect(page.getByTestId('position')).toHaveText('3 / 5', { timeout: 15_000 });
  await page.getByTestId('play').click(); // pause
  await page.goto('./#/progress');
  await expect(page.getByRole('heading', { name: 'Measured' })).toBeVisible();
  await expect(page.getByText(/not proof that you spoke/)).toBeVisible();
  await expect(page.locator('table').first()).toContainText('Test text');

  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Sessions (CSV)' }).click()]);
  const csvText = readFileSync((await csv.path())!, 'utf8');
  expect(csvText.split('\r\n')[0]).toContain('session_id,doc_id,doc_lang,date');
  expect(csvText.split('\r\n').filter(Boolean)).toHaveLength(2);
  const [json] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'All activity (JSON)' }).click()]);
  const jsonText = readFileSync((await json.path())!, 'utf8');
  expect(JSON.parse(jsonText).schema).toBe('imitatio-activity');
  expect(jsonText).not.toContain('first sentence');
  expect(jsonText).not.toContain('Test text');
});

test('optional reflection after a session is saved with the session', async ({ page }) => {
  await page.goto('./#/settings');
  await page.getByLabel(/ask how it felt/).check();
  await addText(page, { text: 'Only one short sentence here.' });
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.getByTestId('play').click();
  await expect(page.getByRole('heading', { name: /How did this session feel/ })).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Confidence speaking: 4 of 5' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Reflection saved.')).toBeVisible();
  await page.goto('./#/progress');
  await expect(page.getByRole('heading', { name: 'Your reflections' })).toBeVisible();
});

test('backup export, delete everything, restore', async ({ page }) => {
  await addText(page, { title: 'Backed up' });
  await page.getByRole('button', { name: 'Needs practice' }).click();
  await page.goto('./#/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup' }).click()]);
  const path = (await dl.path())!;
  const backup = JSON.parse(readFileSync(path, 'utf8'));
  expect(backup.version).toBe(2);
  expect(backup.review).toHaveLength(1);
  await page.getByRole('button', { name: 'Delete all data…' }).click();
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('All data was deleted.')).toBeVisible();
  await page.goto('./#/library');
  await expect(page.getByText('Your library is empty.')).toBeVisible();
  await page.goto('./#/settings');
  await page.locator('input[type=file][accept*="json"]').setInputFiles(path);
  await expect(page.getByText('Restored 1 documents, 1 marked segments')).toBeVisible();
  await page.goto('./#/library');
  await expect(page.getByTestId('doc-item')).toContainText('Backed up');
});

test('recording practice releases the microphone when paused', async ({ page }) => {
  await instrumentMic(page);
  await addText(page);
  await openSettingsPanel(page);
  await page.getByLabel(/Record me during/).click();
  await expect(page.getByLabel(/Record me during/)).toBeChecked();
  // Permission check opens and immediately closes the microphone.
  await expect.poll(() => liveTracks(page)).toBe(0);
  await openSettingsPanel(page);
  await page.getByTestId('play').click();
  await expect(page.locator('.rec').first()).toBeVisible({ timeout: 5000 });
  expect(await liveTracks(page)).toBe(1);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect.poll(() => liveTracks(page)).toBe(0);
  await expect(page.locator('.rec')).toHaveCount(0);
});

test('denied microphone permission is explained and recording stays off', async ({ page }) => {
  await instrumentMic(page, true);
  await addText(page);
  await openSettingsPanel(page);
  await page.getByLabel(/Record me during/).click();
  await expect(page.getByText('Microphone permission was denied.')).toBeVisible();
  await expect(page.getByLabel(/Record me during/)).not.toBeChecked();
});

test('voices: other regional accent is labelled; online voice disclosure', async ({ page }) => {
  await page.goto('./#/import?tab=paste');
  await page.getByLabel('Text').fill('Olá. Tudo bem?');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Language and accent to practise').selectOption('pt-PT');
  await expect(page.getByTestId('accent-note')).toContainText('different regional accent');
  await page.getByLabel('Language and accent to practise').selectOption('fr-FR');
  await expect(page.getByText(/reports this as an online voice/)).toBeVisible();
});

test('imported text cannot run scripts', async ({ page }) => {
  let dialog = false;
  page.on('dialog', async (d) => {
    dialog = true;
    await d.dismiss();
  });
  await page.goto('./#/import?tab=file');
  const payload = 'Hello <img src=x onerror="alert(1)"> world. <script>alert(2)</script> Bye.';
  await page.getByTestId('file-input').setInputFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from(payload) });
  await expect(page.getByTestId('doc-text')).toHaveValue(payload);
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('current-sentence')).toContainText('<img src=x');
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await page.waitForTimeout(300);
  expect(dialog).toBe(false);
  expect(await page.locator('img[src="x"]').count()).toBe(0);
});

/** A 3-second 440 Hz mono 16-bit WAV. */
function wav(seconds = 3, rate = 8000): Buffer {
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
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 8000), 44 + i * 2);
  return b;
}

test('authentic audio: import a recording, split it, practise the clips', async ({ page }) => {
  await page.goto('./#/import?tab=file');
  await page.getByTestId('file-input').setInputFiles({ name: 'speaker.wav', mimeType: 'audio/wav', buffer: wav() });
  await expect(page.getByRole('heading', { name: 'Audio segments' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('0:03.0', { exact: false })).toBeVisible();
  await page.locator('audio').evaluate((a: HTMLAudioElement) => (a.currentTime = 1.2));
  await page.getByRole('button', { name: 'Split here' }).click();
  await expect(page.getByTestId('clip')).toHaveCount(2);
  await page.getByLabel('Transcript of segment 1').fill('First part');
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await expect(page.getByTestId('position')).toHaveText('1 / 2');
  await expect(page.getByTestId('current-sentence')).toHaveText('First part');
  await page.getByTestId('play').click();
  // The clip (1.2 s) plays through a real <audio> element, then the learner's turn starts.
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 8000 });
  await page.goto('./#/library');
  await expect(page.getByTestId('doc-item')).toContainText('Audio');
});

test('keyboard and screen-reader basics on the practice screen', async ({ page }) => {
  await page.goto('./#/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await addText(page);
  // Every button has an accessible name.
  const unnamed = await page.evaluate(() =>
    [...document.querySelectorAll('button')].filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim())).map((b) => b.outerHTML.slice(0, 80)),
  );
  expect(unnamed).toEqual([]);
  await page.locator('body').click({ position: { x: 5, y: 400 } });
  await page.keyboard.press(' ');
  await expect(page.locator('.phase')).toContainText(/Listen to the model|Your turn/);
  await expect(page.locator('.phase')).toContainText('Your turn', { timeout: 5000 });
  const before = Number(await page.getByTestId('countdown').textContent());
  await page.keyboard.press('+');
  await expect.poll(async () => Number(await page.getByTestId('countdown').textContent())).toBeGreaterThan(before);
  await page.keyboard.press(' ');
  await expect(page.getByTestId('live')).toHaveText('Paused.');
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
});

test('new screens open offline after the first visit', async ({ page, context }) => {
  await page.goto('./#/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.goto('./#/about');
  await expect(page.getByRole('heading', { name: 'Learning methods and scientific foundations' })).toBeVisible();
  await page.goto('./#/review');
  await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
  await context.setOffline(false);
});

test('skip link moves focus to the content; the content area is not focusable otherwise', async ({ page }) => {
  await page.goto('./#/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  // Once focus leaves, <main> is no longer focusable (with a permanent tabindex, WebKit
  // moved focus to <main> on every mouse click on a button).
  await page.getByRole('link', { name: 'My Library' }).first().click();
  await expect(page.locator('main')).not.toHaveAttribute('tabindex', /.*/);
});

test('a recording that cannot be stored is kept for this page and explained', async ({ page }) => {
  // Simulates storage that refuses audio (full disk, or Safari private browsing).
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) {
      if (this.name === 'recordings') throw new DOMException('BlobURLs are not yet supported', 'DataCloneError');
      return put.apply(this, args);
    };
  });
  await addText(page);
  await page.getByRole('button', { name: 'Record attempt' }).click();
  await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await expect(page.getByText(/could not be saved on this device/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'My recording' })).toBeEnabled();
});
