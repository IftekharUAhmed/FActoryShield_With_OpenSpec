import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      // REST API surface — controllers are mounted under /api/v1 in Program.cs.
      '/api': {
        target: 'http://localhost:5137',
        changeOrigin: true,
        secure: false,
      },
      // SignalR hub endpoints — the Vite dev server must forward these to the
      // API host too, otherwise /hubs/notifications/negotiate is served by
      // the SPA fallback and returns 404 (PRD §14).
      '/hubs': {
        target: 'http://localhost:5137',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
});
