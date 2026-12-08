import { build } from 'vite';
import { fileURLToPath } from 'node:url';

// Publish the same entry used by the desktop as an offline browser/WebView script.
const root = fileURLToPath(new URL('../', import.meta.url));
await build({
  root,
  configFile: false,
  build: {
    outDir: 'build/shared-core',
    emptyOutDir: true,
    lib: { entry: `${root}/src/core/index.ts`, name: 'OffworkCore', formats: ['iife'], fileName: () => 'offwork-core.js' },
  },
});
