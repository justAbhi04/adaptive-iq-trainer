import { defineConfig } from 'vite';

// The root .env (one folder up) is shared by the backend and the frontend.
// Only variables starting with VITE_ reach the browser code.
export default defineConfig({
  base: './', // relative asset paths, so the build works at a domain root or under /repo-name/ on GitHub Pages
  envDir: '..',
  server: {
    port: 5173,
    // During development, API calls go to the FastAPI backend on port 8000.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    testTimeout: 60000,
  },
});
