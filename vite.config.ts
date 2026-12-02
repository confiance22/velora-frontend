import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  preview: {
    proxy: {
      '/api': { target: 'https://velora-backend.fly.dev', changeOrigin: true },
    },
  },
  build: {
    // Do not use the object form of manualChunks here: it pulls React into the
    // three.js chunk and makes every route download WebGL. Vite already splits
    // the GLB configurator into a lazy chunk from BikeDetailsPage.
  },
});
