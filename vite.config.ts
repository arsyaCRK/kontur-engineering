import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createSpa404Html } from './src/build/spa404';

function spa404Plugin(): Plugin {
  let resolvedBase = '/';

  return {
    name: 'kontur-spa-404',
    configResolved(config) {
      resolvedBase = config.base;
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: '404.html',
        source: createSpa404Html(resolvedBase),
      });
    },
  };
}

export default defineConfig(() => {
  const base = process.env.VITE_BASE_PATH || '/';

  return {
    base,
    plugins: [react(), tailwindcss(), spa404Plugin()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/three/') ||
              id.includes('node_modules/@react-three/')
            ) {
              return 'three-vendor';
            }
            return undefined;
          },
        },
      },
    },
  };
});
