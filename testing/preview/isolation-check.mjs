// Checks in real Chrome that the preview build is isolated from the production build when it is
// served from a different origin, and shows that a sub-path of the same origin is NOT isolated.
// Usage: npm run build && npm run build:preview && node testing/preview/isolation-check.mjs
// (CHROME env var overrides the Chrome path.)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(path.join(os.tmpdir(), 'imitatio-isolation-'));
const servers = [];
const serve = async (dir, port) => {
  servers.push(spawn('node', [path.join(ROOT, 'tests/support/offline-switch-server.mjs'), dir, String(port)], { stdio: 'ignore' }));
  for (let i = 0; i < 40; i++) {
    try { if ((await fetch(`http://localhost:${port}/`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`server on ${port} did not start`);
};
// Same-origin sub-path layout: production at /, preview at /preview/.
const combined = path.join(tmp, 'combined');
cpSync(path.join(ROOT, 'dist'), combined, { recursive: true });
cpSync(path.join(ROOT, 'dist-preview'), path.join(combined, 'preview'), { recursive: true });
await serve(path.join(ROOT, 'dist'), 4177); //        production  http://localhost:4177
await serve(path.join(ROOT, 'dist-preview'), 4178); // preview     http://127.0.0.1:4178 (different host = different origin)
await serve(combined, 4179); //                       both, one origin http://localhost:4179 and /preview/

const results = [];
const check = (name, ok, detail = '') => results.push({ check: name, result: ok ? 'PASS' : 'FAIL', detail });
const ctx = await chromium.launchPersistentContext(path.join(tmp, 'profile'), { executablePath: CHROME });
const page = ctx.pages()[0] ?? (await ctx.newPage());
const state = () =>
  page.evaluate(async () => ({
    origin: location.origin,
    dbs: (await indexedDB.databases()).map((d) => d.name),
    docs: await new Promise((res) => {
      const q = indexedDB.open('imitatio');
      q.onsuccess = () => {
        const d = q.result;
        if (!d.objectStoreNames.contains('docs')) return res([]);
        const r = d.transaction('docs').objectStore('docs').getAll();
        r.onsuccess = () => res(r.result.map((x) => x.title));
      };
      q.onerror = () => res(['(error)']);
    }),
    settings: localStorage.getItem('imitatio.settings.v1'),
    sw: (await navigator.serviceWorker.getRegistrations()).map((r) => r.scope),
    caches: await caches.keys(),
    manifest: await fetch(document.querySelector('link[rel=manifest]').href).then((r) => r.json()).then((m) => ({ name: m.name, id: m.id ?? null })),
    banner: !!document.querySelector('.preview-banner'),
  }));
async function addText(base, title) {
  await page.goto(`${base}#/import?tab=paste`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Text').fill('One sentence. Another sentence.');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Save and practise' }).click();
  await page.getByTestId('current-sentence').waitFor();
  await page.goto(`${base}#/settings`);
  await page.getByRole('button', { name: title.includes('PREVIEW') ? 'Dark' : 'Sepia' }).click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(500);
}

// 1. Separate origins.
await addText('http://localhost:4177/', 'Production text');
await addText('http://127.0.0.1:4178/', 'PREVIEW text');
const prod = (await page.goto('http://localhost:4177/#/library'), await state());
const prev = (await page.goto('http://127.0.0.1:4178/#/library'), await state());
check('IndexedDB: production sees only its own text', JSON.stringify(prod.docs) === '["Production text"]', JSON.stringify(prod.docs));
check('IndexedDB: preview sees only its own text', JSON.stringify(prev.docs) === '["PREVIEW text"]', JSON.stringify(prev.docs));
check('Local storage: settings are separate', JSON.parse(prod.settings).theme === 'sepia' && JSON.parse(prev.settings).theme === 'dark', `production ${JSON.parse(prod.settings).theme}, preview ${JSON.parse(prev.settings).theme}`);
check('Service workers: each origin has only its own', prod.sw.every((s) => s.startsWith('http://localhost:4177/')) && prev.sw.every((s) => s.startsWith('http://127.0.0.1:4178/')) && prod.sw.length === 1 && prev.sw.length === 1, `${prod.sw} | ${prev.sw}`);
check('Cache Storage: separate per origin', prod.caches.length > 0 && prev.caches.length > 0, `production ${prod.caches.length} caches, preview ${prev.caches.length} caches (each origin can list only its own)`);
check('App identity: different manifest name and id', prod.manifest.name !== prev.manifest.name && prod.manifest.id === null && prev.manifest.id === './?channel=preview', `${JSON.stringify(prod.manifest)} | ${JSON.stringify(prev.manifest)}`);
check('Preview banner only in the preview', !prod.banner && prev.banner);

// 2. Same origin, different path: NOT isolated.
await addText('http://localhost:4179/', 'Production text');
await page.goto('http://localhost:4179/preview/#/library');
await page.waitForTimeout(800);
const sub = await state();
check('Same origin, /preview/ path: storage is SHARED (shown for comparison; expected)', sub.docs.includes('Production text'), `preview at /preview/ sees ${JSON.stringify(sub.docs)}; settings theme ${JSON.parse(sub.settings ?? '{}').theme}`);

await ctx.close();
servers.forEach((s) => s.kill());
rmSync(tmp, { recursive: true, force: true });
console.table(results);
process.exit(results.some((r) => r.result === 'FAIL') ? 1 : 0);
