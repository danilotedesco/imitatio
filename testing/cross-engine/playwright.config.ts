import { defineConfig, devices } from '@playwright/test';

/**
 * Runs Imitatio's end-to-end suite in WebKit and Firefox with Playwright 1.48.
 * Used by run.sh from a separate work folder: Playwright 1.65 (the project's
 * version) has no WebKit/Firefox builds for macOS 12, and mixing two Playwright
 * versions in one node_modules is not supported.
 *
 * IMITATIO_DIR must point to the project (set by run.sh); the app is served
 * from its dist/ folder with `vite preview`.
 */
const project = process.env.IMITATIO_DIR!;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: 'results.json' }]],
  use: { baseURL: 'http://localhost:4173/', trace: 'off' },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', cwd: project, url: 'http://localhost:4173/', reuseExistingServer: true },
  projects: [
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 860 },
        // Fake microphone without a permission prompt.
        launchOptions: { firefoxUserPrefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'media.autoplay.default': 0 } },
      },
      testIgnore: /mobile\.spec\.ts/,
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 860 } }, testIgnore: /mobile\.spec\.ts/ },
    // Tall viewport: no click needs scrolling. Playwright's WebKit on macOS 12 sends
    // inconsistent coordinates for clicks after scrolling (see docs/VALIDATION_REPORT.md §1.3).
    { name: 'webkit-tall', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 1600 } }, testIgnore: /mobile\.spec\.ts/ },
    { name: 'webkit-iphone', use: { ...devices['iPhone 13'] }, testMatch: /mobile\.spec\.ts/ },
  ],
});
