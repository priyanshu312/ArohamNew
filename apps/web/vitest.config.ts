import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

// Unit tests for hooks and views. Runs in happy-dom with the app's own aliases.
// The backend is never called: tests use MSW handlers (test/msw/) instead.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // happy-dom rather than jsdom: jsdom's AbortSignal is rejected by Node's
      // fetch, which breaks MSW interception.
      environment: 'happy-dom',
      // The app (localhost:3000 in tests) calls the API on another origin; MSW
      // answers those calls, so the browser's same-origin check is not wanted.
      environmentOptions: {
        happyDOM: { settings: { fetch: { disableSameOriginPolicy: true } } },
      },
      // Node 25+ ships its own experimental localStorage global, which hides the
      // DOM one. Turn it off so tests get the browser-style storage.
      pool: 'forks',
      poolOptions: { forks: { execArgv: ['--no-experimental-webstorage'] } },
      globals: true,
      setupFiles: ['./test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}', 'vite-plugins/**/*.test.ts'],
      exclude: ['e2e/**', 'node_modules/**'],
      restoreMocks: true,
    },
  }),
)
