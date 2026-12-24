import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const evidenceRoot = path.resolve(__dirname, '../../docs/milestones/m7-native-evidence/playwright');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: path.join(evidenceRoot, 'test-results'),
  reporter: [
    ['list'],
    ['json', { outputFile: path.join(evidenceRoot, 'results.json') }],
    ['html', { outputFolder: path.join(evidenceRoot, 'html-report'), open: 'never' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:3012',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command:
      'node ./node_modules/next/dist/bin/next build && node ./node_modules/next/dist/bin/next start --port 3012',
    url: 'http://127.0.0.1:3012',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
