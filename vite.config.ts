import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

const page = (name: string): string => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  resolve: {
    dedupe: ['three'],
    alias: {
      // N8AO's bundle imports `Pass` from pmndrs/postprocessing only for N8AOPostPass, which this project does
      // not use (we use N8AOPass with three's EffectComposer). That package does not support three 0.188, so
      // the unused import points to a one-line re-export of three's Pass instead (src/render/postprocessingShim.ts).
      postprocessing: fileURLToPath(new URL('./src/render/postprocessingShim.ts', import.meta.url)),
    },
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173 },
  build: {
    target: 'es2022',
    rolldownOptions: {
      input: {
        main: page('index.html'),
        controller: page('controller.html'),
        mocap: page('mocap-preview.html'),
      },
    },
  },
});
