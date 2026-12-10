import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Vite builds the app; the PWA plugin adds offline support and lets it be
// installed on a tablet's home screen.
export default defineConfig({
  // GitHub Pages serves the app from /<repo-name>/, so the build reads BASE_PATH.
  base: process.env.BASE_PATH || '/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Assistant Principal Assistant',
        short_name: 'AP Assistant',
        description: 'A personal daily command center.',
        theme_color: '#3f6b66',
        background_color: '#f7f3ec',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}'] },
    }),
  ],
  test: { environment: 'node', setupFiles: ['tests/setup.js'], include: ['tests/unit/**/*.test.js'] },
});
