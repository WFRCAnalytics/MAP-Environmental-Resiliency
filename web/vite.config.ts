import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/**
 * MapLibre 6 starts its web worker from `maplibre-gl-worker.mjs` next to its own module, and that file
 * imports `maplibre-gl-shared.mjs`. The bundler does not know about this runtime link, so copy both files
 * into `assets/` untouched (the worker path MapLibre looks for when the bundle sits in `assets/`).
 */
function maplibreWorker(): Plugin {
  return {
    name: 'maplibre-worker',
    generateBundle() {
      for (const f of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) {
        this.emitFile({ type: 'asset', fileName: `assets/${f}`, source: readFileSync(`node_modules/maplibre-gl/dist/${f}`) });
      }
    },
  };
}

// base './' keeps every URL relative, so the build works from any GitHub Pages path
export default defineConfig({
  base: './',
  plugins: [svelte(), maplibreWorker()],
  // in development MapLibre must stay out of the pre-bundle so its worker file is found next to it
  optimizeDeps: { exclude: ['maplibre-gl'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
