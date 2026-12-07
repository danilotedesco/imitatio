import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test as base, type BrowserContext, type Page } from '@playwright/test';

export { expect } from '@playwright/test';
export type { Page } from '@playwright/test';

/**
 * Shared test setup for all engines. In the project's own configuration (Chrome)
 * every option below is off, so tests behave exactly as before. The cross-engine
 * configuration (testing/cross-engine) turns them on where an engine's automation
 * needs them. None of them is a physical device or a real microphone.
 */
export const test = base.extend<{ persistentContext: boolean; offlineSwitch: string | undefined; syntheticMic: boolean; _mic: void }>({
  /** Run in a persistent browser profile (as a normal, non-private window) instead of an ephemeral one. */
  persistentContext: [false, { option: true }],
  /** URL of a test server whose network can be switched off (see tests/support/offline-switch-server.mjs). */
  offlineSwitch: [undefined, { option: true }],
  /** Replace getUserMedia with a Web Audio test tone, for engines whose automation has no fake microphone. */
  syntheticMic: [false, { option: true }],

  context: async ({ context, persistentContext, browserName, playwright }, use, testInfo) => {
    if (!persistentContext) return use(context);
    const u = testInfo.project.use as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const dir = mkdtempSync(path.join(os.tmpdir(), 'imitatio-profile-'));
    const ctx = await playwright[browserName].launchPersistentContext(dir, {
      ...(u.launchOptions ?? {}),
      viewport: u.viewport,
      userAgent: u.userAgent,
      deviceScaleFactor: u.deviceScaleFactor,
      isMobile: u.isMobile,
      hasTouch: u.hasTouch,
      baseURL: u.baseURL,
      permissions: u.permissions,
      acceptDownloads: true,
    });
    await use(ctx);
    await ctx.close();
    rmSync(dir, { recursive: true, force: true });
  },

  _mic: [
    async ({ page, syntheticMic, offlineSwitch }, use) => {
      if (syntheticMic) await installSyntheticMic(page);
      await use();
      // Whatever happened in the test, give the next test its network back.
      if (offlineSwitch) await fetch(`${offlineSwitch.replace(/\/$/, '')}/__network/on`).catch(() => undefined);
    },
    { auto: true },
  ],
});

/** A microphone made of a 220 Hz Web Audio tone, recorded through the browser's real MediaRecorder. */
export async function installSyntheticMic(page: Page) {
  await page.addInitScript(() => {
    const md = navigator.mediaDevices;
    if (!md) return;
    (window as unknown as { __syntheticMicDevices: MediaDevices }).__syntheticMicDevices = md; // keep the object (and this override) alive
    md.getUserMedia = async (c?: MediaStreamConstraints) => {
      if (!c?.audio) throw new DOMException('Only audio is simulated', 'NotSupportedError');
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.frequency.value = 220;
      const dest = ctx.createMediaStreamDestination();
      osc.connect(dest);
      osc.start();
      await ctx.resume().catch(() => undefined);
      return dest.stream;
    };
  });
}

/**
 * Takes the app's network away. With an offline switch, the test server stops
 * answering (as when the connection is lost); otherwise Playwright's offline
 * emulation is used. Firefox and WebKit cannot reload a page under the emulation.
 */
export async function setNetwork(context: BrowserContext, offlineSwitch: string | undefined, online: boolean) {
  if (offlineSwitch) {
    const r = await fetch(`${offlineSwitch.replace(/\/$/, '')}/__network/${online ? 'on' : 'off'}`);
    if (!r.ok) throw new Error(`offline switch: HTTP ${r.status}`);
  } else await context.setOffline(!online);
}

/** The key that moves focus to the next link: Safari and WebKit skip links on plain Tab by default. */
export const linkTabKey = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
