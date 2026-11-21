import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The browser calls /api on the same address (5173), so login cookies just work
    // and there are no CORS problems while developing.
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
  // used by "npm test"
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.js'],
    css: false,
  },
});
