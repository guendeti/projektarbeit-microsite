import { defineConfig } from '@playwright/test';
import astroConfig from './astro.config.mjs';

const origin = 'http://127.0.0.1:4396';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  use: { baseURL: origin, browserName: 'chromium' },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4396',
    url: new URL(astroConfig.base, origin).href,
    reuseExistingServer: false,
  },
});
