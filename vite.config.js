import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: '0.0.0.0', port: 3100, strictPort: true },
  preview: { host: '0.0.0.0', port: 3100 },
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
});
