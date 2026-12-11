import { defineConfig } from 'vite';
// Relative base so the build runs from any folder or static host (and inside an iframe embed).
// In development, `npm run server` runs the backend on :8787 and Vite forwards /api and /embed to it.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 },
  server: { proxy: { '/api': 'http://localhost:8787', '/embed': 'http://localhost:8787', '/connect': 'http://localhost:8787' } },
});
