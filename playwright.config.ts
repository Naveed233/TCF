import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests for the web build.
 * - `npm run e2e`: builds the web app and tests it locally (offline build, no AI).
 * - `npm run e2e:live`: tests the deployed site, including the AI features.
 */
const live = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: live ?? 'http://localhost:8089',
    viewport: { width: 420, height: 900 },
    trace: 'off',
    permissions: ['microphone'],
    launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
  },
  projects: [
    // Features that work without the AI server (offline build or live site).
    { name: 'app', use: { ...devices['Desktop Chrome'], viewport: { width: 420, height: 900 } }, testIgnore: /ai\.spec\.ts/ },
    // AI features: only meaningful against a deployed site with the backend connected.
    ...(live ? [{ name: 'ai', use: { ...devices['Desktop Chrome'], viewport: { width: 420, height: 900 } }, testMatch: /ai\.spec\.ts/ }] : []),
  ],
  webServer: live
    ? undefined
    : { command: 'node scripts/serve-dist.cjs dist 8089', url: 'http://localhost:8089', reuseExistingServer: true },
});
