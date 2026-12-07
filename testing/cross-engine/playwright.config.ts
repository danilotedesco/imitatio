import { defineConfig, devices } from '@playwright/test';

/**
 * Runs Imitatio's end-to-end suite in Firefox and WebKit with an older Playwright
 * (see run.sh): Playwright 1.65, the project's version, has no Firefox or WebKit
 * builds for macOS 12. The test files are the project's own; options defined in
 * tests/e2e/support.ts adapt only the automation, never the assertions:
 *
 *   offlineSwitch      the app is served by tests/support/offline-switch-server.mjs, and
 *                      "offline" means that server stops answering. Playwright's offline
 *                      emulation breaks page reloads in Firefox and WebKit.
 *   syntheticMic       WebKit automation has no fake microphone; a Web Audio tone is recorded
 *                      through the real MediaRecorder instead. Firefox uses its fake stream.
 *   persistentContext  WebKit's ephemeral sessions refuse to store audio, like Safari Private
 *                      Browsing. A persistent profile matches a normal Safari window. The
 *                      ephemeral behaviour is tested on purpose in "webkit-private".
 *
 * IMITATIO_DIR must point to the project (set by run.sh).
 */
const project = process.env.IMITATIO_DIR!;
const PORT = 4176;
const base = `http://localhost:${PORT}/`;
const desktopIgnore = [/mobile\.spec\.ts/, /private-mode\.spec\.ts/];

export default defineConfig({
  testDir: process.env.XENGINE_TESTDIR ?? 'tests/e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: `results-${process.env.PW_PROJECT ?? 'all'}.json` }]],
  use: { baseURL: base, trace: 'off', offlineSwitch: base.slice(0, -1) } as never,
  webServer: { command: `node tests/support/offline-switch-server.mjs dist ${PORT}`, cwd: project, url: base, reuseExistingServer: false },
  projects: [
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 860 },
        // Firefox's own fake microphone, without a permission prompt.
        launchOptions: { firefoxUserPrefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'media.autoplay.default': 0 } },
      },
      testIgnore: desktopIgnore,
    },
    {
      name: 'firefox-mobile',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 412, height: 915 },
        hasTouch: true, // Firefox has no isMobile emulation; touch is needed for tap()
        launchOptions: { firefoxUserPrefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'media.autoplay.default': 0 } },
      },
      testMatch: /mobile\.spec\.ts/,
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 860 }, persistentContext: true, syntheticMic: true } as never, testIgnore: desktopIgnore },
    { name: 'webkit-iphone', use: { ...devices['iPhone 13'], persistentContext: true, syntheticMic: true } as never, testMatch: /mobile\.spec\.ts/ },
    { name: 'webkit-private', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 860 }, syntheticMic: true } as never, testMatch: /private-mode\.spec\.ts/ },
  ],
});
