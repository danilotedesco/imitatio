import { defineConfig, devices } from '@playwright/test';

const chrome = process.env.CHROME_PATH ?? (process.platform === 'linux' ? '/usr/bin/google-chrome' : undefined);
const launchOptions = {
  executablePath: chrome,
  // A fake microphone so recording can be tested without hardware.
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
};

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173/', permissions: ['microphone'], launchOptions, trace: 'retain-on-failure' },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 }, launchOptions }, testIgnore: [/mobile\.spec\.ts/, /private-mode\.spec\.ts/] },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions }, testMatch: /mobile\.spec\.ts/ },
  ],
});
