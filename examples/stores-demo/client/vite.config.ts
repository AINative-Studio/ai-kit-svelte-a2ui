import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [svelte()],
  // Defensive dedupe against npm-link duplicating the svelte module graph
  // while this package is not yet published.
  resolve: {
    dedupe: ['svelte'],
  },
})
