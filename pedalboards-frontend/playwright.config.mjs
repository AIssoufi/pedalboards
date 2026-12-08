import { defineConfig, devices } from '@playwright/test';

// Utils
import { findFreePort } from './smoke/utils.mjs';

// Constants
import { PREVIEW_HOST } from './smoke/constants.mjs';

// Width of a phone, at which the pages must not scroll sideways, and a matching height
const PHONE_VIEWPORT = { width: 390, height: 844 };

// Port of the preview server: SMOKE_PORT, or a port free when the smoke test starts, so that it
// runs beside the dev servers and the smoke tests of other worktrees. Each worker reads this file
// again and inherits the port that the runner picked
process.env.SMOKE_PORT ??= String(await findFreePort());

const PREVIEW_URL = `http://${PREVIEW_HOST}:${process.env.SMOKE_PORT}`;

// Most time the preview server takes to start, in milliseconds
const PREVIEW_START_TIMEOUT_MS = 30_000;

// Set by the CI
const IS_CI = Boolean(process.env.CI);

// The smoke test of the build (docs/decisions/0019-a-smoke-test-in-real-browsers.md): `pnpm run
// build` first, then `pnpm run test:smoke`
export default defineConfig({
  testDir: 'smoke',
  testMatch: '*.smoke.mjs',
  fullyParallel: true,
  // A test.only left in a commit would skip the others without a word
  forbidOnly: IS_CI,
  // The annotations of GitHub show a failure in the pull request; the list shows the progress
  reporter: IS_CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: PREVIEW_URL,
    // Kept for a failed test only, to replay it from the artifact of the CI
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: PHONE_VIEWPORT } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: PHONE_VIEWPORT } }
  ],
  // Serves the build as Cloudflare Pages does, each route answered by index.html. Never a server
  // already running, which may serve another build
  webServer: {
    command: `vite preview --host ${PREVIEW_HOST} --port ${process.env.SMOKE_PORT} --strictPort`,
    url: PREVIEW_URL,
    reuseExistingServer: false,
    timeout: PREVIEW_START_TIMEOUT_MS
  }
});
