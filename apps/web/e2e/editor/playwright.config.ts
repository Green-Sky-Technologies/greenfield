import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from '../app/support/env';

/**
 * The embedded editor on the project page, signed in through real Clerk, in Chromium, WebKit
 * and Firefox.
 *
 *   pnpm --filter @greenfield/web e2e:editor                    # all three engines
 *   pnpm --filter @greenfield/web e2e:editor --project chromium
 *
 * Reuses the app suite's setup/teardown (Clerk users and orgs for this run, deleted afterwards).
 * The web server is `next dev` on 3101 (its `predev` fetches the editor if it's missing). Set
 * DATABASE_URL to a migrated local database; it wins over apps/web/.env.local. The server runs
 * without the figcraft-cli pin, so a real job start fails at once instead of starting a Vercel
 * Sandbox (a reused server must be started the same way).
 */
loadEnv();
const PORT = Number(process.env.E2E_PORT ?? 3101);
const viewport = { width: 1440, height: 900 };
const spec = /editor\/.*\.spec\.ts$/;

export default defineConfig({
  testDir: '..',
  outputDir: '../../test-results/e2e-editor',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, viewport, trace: 'retain-on-failure' },
  projects: [
    { name: 'setup', testMatch: /app\/global\.setup\.ts/, teardown: 'teardown' },
    { name: 'teardown', testMatch: /app\/global\.teardown\.ts/ },
    {
      name: 'chromium',
      testMatch: spec,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], viewport },
    },
    {
      name: 'webkit',
      testMatch: spec,
      dependencies: ['setup'],
      use: { ...devices['Desktop Safari'], viewport },
    },
    {
      name: 'firefox',
      testMatch: spec,
      dependencies: ['setup'],
      use: { ...devices['Desktop Firefox'], viewport },
    },
  ],
  webServer: {
    command: `pnpm dev --port ${PORT}`,
    env: {
      GREENFIELD_FIGCRAFT_CLI_URL: 'off',
      ANTHROPIC_BASE_URL: `http://127.0.0.1:${process.env.STUB_MODEL_PORT ?? 35416}`,
    },
    cwd: '../..',
    url: `http://localhost:${PORT}/editor/index.html`,
    reuseExistingServer: true,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
