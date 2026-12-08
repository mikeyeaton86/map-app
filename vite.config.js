import { defineConfig } from 'vite';
// Relative base so the build runs from any folder or static host (and inside an iframe embed).
export default defineConfig({ base: './', build: { assetsInlineLimit: 0 } });
