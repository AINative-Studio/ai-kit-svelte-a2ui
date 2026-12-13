import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [sveltekit()],
  // Defensive dedupe against npm-link duplicating the svelte module graph
  // while this package is not yet published - see the repo root README's
  // "Working with the examples" section.
  resolve: {
    dedupe: ['svelte'],
  },
})
