import { chromium } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
// Upgrade and recovery check in real Chrome (desktop). Run with testing/upgrade/run.sh,
// which builds 0.1 (tag production-0.1.0-live) and the current version into a temporary folder.
//   WORK     temporary folder containing v01/dist and a profile directory
//   CHROME   path to Google Chrome
const ROOT = process.env.ROOT;
const S = process.env.WORK;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const serve = async (dir) => {
  const p = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', '4180', '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://localhost:4180/')).ok) return p; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('server did not start');
};
const stop = async () => { try { execSync('lsof -ti tcp:4180 -sTCP:LISTEN | xargs kill'); } catch {} for (let i = 0; i < 40; i++) { try { await fetch('http://localhost:4180/'); } catch { return; } await new Promise((r) => setTimeout(r, 250)); } throw new Error('server still up'); };
const ctx = await chromium.launchPersistentContext(`${S}/recovery-profile-${Date.now()}`, { executablePath: CHROME, serviceWorkers: 'block', acceptDownloads: true });
const page = ctx.pages()[0] ?? await ctx.newPage();
page.setDefaultTimeout(20000);
let srv;
process.on('exit', () => srv?.kill());
const cdp = await ctx.newCDPSession(page);
const clearCache = () => cdp.send('Network.clearBrowserCache');
const log = (...a) => console.log('•', ...a);
// Phase 1: version 0.1 with a text and progress, created through the 0.1 UI.
await clearCache(); srv = await serve(`${S}/v01/dist`);
await page.goto('http://localhost:4180/#/library');
await page.waitForTimeout(1500);
await page.evaluate(() => new Promise((res, rej) => {
  const q = indexedDB.open('imitatio');
  q.onsuccess = () => { const d = q.result; const tx = d.transaction(['docs', 'progress'], 'readwrite');
    tx.objectStore('docs').put({ id: 'k1', title: 'Kept across versions', text: 'Hello there. How are you today? I am fine.', lang: 'en-US', source: { kind: 'paste' }, createdAt: 1, updatedAt: Date.now() });
    tx.objectStore('progress').put({ docId: 'k1', level: 'sentence', index: 1, practiced: ['s0'], mode: 'repeat', updatedAt: 1 });
    tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); };
  q.onerror = () => rej(q.error);
}));
await page.reload();
await page.waitForTimeout(800);
log('0.1 db version', await page.evaluate(async () => (await indexedDB.databases()).map((d) => `${d.name}@${d.version}`)));
await page.goto('http://localhost:4180/#/library');
log('0.1 library', (await page.locator('body').innerText()).includes('Kept across versions'));
await stop(srv);
// Phase 2: version 0.2 on the same origin.
await clearCache(); srv = await serve(`${S}/v02/dist`);
await page.goto('http://localhost:4180/');
await page.getByRole('heading', { name: 'Imitatio has been updated' }).waitFor();
log('0.2 shows pre-upgrade screen');
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save backup (texts and progress)' }).click()]);
const backupPath = `${S}/recovery-v1-backup.json`;
await dl.saveAs(backupPath);
const b = JSON.parse(readFileSync(backupPath, 'utf8'));
log('backup', b.version, b.docs.map((d) => d.title), 'progress', b.progress.length);
await page.getByRole('button', { name: 'Continue to Imitatio' }).click();
await page.goto('http://localhost:4180/#/library');
await page.getByText('Kept across versions').waitFor();
log('0.2 library after upgrade OK; db', await page.evaluate(async () => (await indexedDB.databases()).map((d) => `${d.name}@${d.version}`)));
await stop(srv);
// Phase 3: going back to 0.1. Without action, 0.1 cannot open the upgraded library.
await page.goto('about:blank');
await clearCache(); srv = await serve(`${S}/v01/dist`);
await page.goto('http://localhost:4180/#/library');
await page.waitForTimeout(2000);
log('0.1 on upgraded library:', (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 300));
// Manual recovery: delete this site's library, then restore the pre-upgrade backup in 0.1.
await page.goto('about:blank');
await page.goto('http://localhost:4180/#/settings');
await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('imitatio'); q.onsuccess = q.onerror = q.onblocked = r; }));
await page.goto('about:blank');
await page.goto('http://localhost:4180/#/settings');
await page.waitForTimeout(1000);
await page.locator('input[type=file][accept*=json]').setInputFiles(backupPath);
await page.waitForTimeout(1500);
log('0.1 message after restore:', await page.locator('[role=status], .notice').allInnerTexts());
await page.goto('about:blank');
await page.goto('http://localhost:4180/#/library');
await page.waitForTimeout(1500);
log('0.1 library after restoring the pre-upgrade backup:', (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 200));
log('db', await page.evaluate(async () => (await indexedDB.databases()).map((d) => `${d.name}@${d.version}`)));
await stop();
await ctx.close();
