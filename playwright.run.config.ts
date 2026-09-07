import { defineConfig } from '@playwright/test';

/**
 * Config for running generated proloq tests.
 * No testDir restriction — the spec path is passed explicitly.
 * Used by `proloq <url> --run`.
 */
export default defineConfig({
  timeout: 30000,
  use: {
    viewport: { width: 1280, height: 720 },
  },
});
