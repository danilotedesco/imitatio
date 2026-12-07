import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// IMITATIO_CHANNEL=preview builds the test version for a separate preview address: its own
// app name, manifest id and theme colour (so an installed preview is a different app from
// the public one) and a visible "Preview" banner. Storage is isolated by the preview's
// different origin. The production build is unchanged.
const channel = process.env.IMITATIO_CHANNEL === 'preview' ? 'preview' : 'production';
const preview = channel === 'preview';

// BASE_PATH lets the same build run at the domain root or in a sub-folder
// (e.g. GitHub Pages at /imitatio/). Relative './' works for both.
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __APP_CHANNEL__: JSON.stringify(channel) },
  plugins: [
    react(),
    // The licence and the third-party notices travel with the built site (minification drops
    // most libraries' licence comments). Linked from the About page.
    {
      name: 'imitatio-licence-files',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'LICENSE.txt', source: readFileSync(new URL('./LICENSE', import.meta.url), 'utf8') });
        this.emitFile({ type: 'asset', fileName: 'THIRD_PARTY_NOTICES.txt', source: readFileSync(new URL('./THIRD_PARTY_NOTICES.md', import.meta.url), 'utf8') });
      },
    },
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        ...(preview ? { id: './?channel=preview' } : {}),
        name: preview ? 'Imitatio Preview (test build)' : 'Imitatio — Listen. Imitate. Improve.',
        short_name: preview ? 'Imitatio Test' : 'Imitatio',
        description: 'Turn your own texts into listening, repetition and shadowing practice.',
        theme_color: preview ? '#7a4b00' : '#39796b',
        background_color: '#f7f6f2',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2,txt}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
        // Opening the licence files must show them, not the app.
        navigateFallbackDenylist: [/\.txt$/],
      },
    }),
  ],
  build: { target: 'es2020', sourcemap: false },
  worker: { format: 'es' },
});
