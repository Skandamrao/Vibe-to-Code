import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  // ─── Dev Server ──────────────────────────────────────────────
  server: {
    port: 3000,
    open: true, // auto-open browser on `npm run dev`
  },

  // ─── Path Aliases ────────────────────────────────────────────
  // Use @ as a shorthand for the src/ directory in imports:
  //   import { formatDate } from '@/utils/formatters';
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  // ─── Build Options ───────────────────────────────────────────
  build: {
    outDir: 'dist',
    sourcemap: true,
  },

  // ─── Test Configuration ──────────────────────────────────────
  test: {
    globals: true,
    environment: 'jsdom',
  },
});
