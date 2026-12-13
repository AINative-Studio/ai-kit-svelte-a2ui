/// <reference types="vitest/config" />
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [sveltekit()],
  // Svelte 5's package.json "exports" has separate browser/server
  // conditions - without this, Vitest's Node environment resolves the
  // server-side Svelte build, where mount() throws
  // lifecycle_function_unavailable.
  resolve: {
    conditions: ['browser'],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.ts'],
    // ssr.test.ts and hydration.test.ts are excluded from the default
    // run (and run separately via `npm run test:ssr`, which sets
    // SSR_TESTS=1): they override `environment` to 'node' for a true
    // server context, but v8's coverage instrumentation of a .svelte
    // file gets corrupted when the SAME file is also exercised under
    // jsdom in the same `vitest run --coverage` invocation - confirmed
    // by a ~7-point branch-coverage swing on
    // ComponentMapper.svelte/A2UIRenderer.svelte that disappeared once
    // these two files were run separately.
    exclude: process.env.SSR_TESTS ? [] : ['tests/ssr.test.ts', 'tests/hydration.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        'examples/',
        '.svelte-kit/',
        'src/routes/',
        '**/*.config.{ts,js}',
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/index.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
})
