import { defineConfig } from '@playwright/test';

// The suite runs its own server on a separate port, so it never depends on `npm run dev`.
// Set BROWSER_PATH to use an installed Chromium-based browser instead of Playwright's download.
const port = 4174;
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  reporter: 'line',
  outputDir: 'node_modules/.cache/playwright',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1440, height: 900 },
    // The 3D office also has to run on machines without a graphics card.
    launchOptions: { args: ['--enable-unsafe-swiftshader'], ...(process.env.BROWSER_PATH && { executablePath: process.env.BROWSER_PATH }) },
  },
  webServer: { command: `python3 -m http.server ${port} --bind 127.0.0.1`, port, reuseExistingServer: false, stdout: 'ignore', stderr: 'ignore' },
});
