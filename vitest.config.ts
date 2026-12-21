import { defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// One test run for the whole monorepo: every package is its own Vitest project.
// `extends: true` makes a project inherit this file's settings (e.g. ssr.resolve).
export default defineConfig({
  // Tests import workspace packages from their TypeScript source (see tsconfig.base.json).
  ssr: {
    resolve: {
      conditions: ['@fair-booking/source', ...defaultServerConditions],
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: 'shared', root: 'packages/shared' } },
      { extends: true, test: { name: 'api', root: 'apps/api' } },
    ],
  },
});
