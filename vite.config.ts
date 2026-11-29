import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Two static pages: the game and the privacy policy (app stores and ad
// networks require a public privacy policy URL).
export default defineConfig({
  // Relative paths: works under /tessel/ on GitHub Pages, on any domain,
  // and inside a Capacitor app (files served from the app bundle).
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        privacy: resolve(import.meta.dirname, 'privacy.html'),
      },
    },
  },
});
