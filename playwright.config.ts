import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './out-test',
  timeout: 30000,
  use: {
    viewport: { width: 1280, height: 720 },
  },
});
