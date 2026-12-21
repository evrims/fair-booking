import { defineConfig } from 'vitest/config';

// One test run for the whole monorepo: every package is its own Vitest project.
// A package can add its own vitest.config.ts later (e.g. the web app needs jsdom).
export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/*'],
  },
});
