import path from 'node:path';
import svgr from 'vite-plugin-svgr';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  // As in the app build, so `*.svg?react` imports render as components in tests.
  plugins: [svgr()],
  resolve: {
    alias: {
      react: path.resolve('./node_modules/react'),
      'react-dom': path.resolve('./node_modules/react-dom'),
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    globalSetup: ['scripts/vitest-global-setup.mjs'],
    setupFiles: ['src/setupTests.ts'],
    globals: true,
    // Unit/component tests live under src/. Both Playwright e2e suites run on
    // their own runner (@playwright/test), so keep them out of the Vitest pass.
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: [...configDefaults.exclude, 'e2e/**', 'tests/e2e/**'],
  },
});
