export default defineNuxtConfig({
  compatibilityDate: '2026-11-30',
  ssr: true,
  devtools: { enabled: false },
  runtimeConfig: { apiBase: 'http://127.0.0.1:18081', devDomain: '', previewHost: '', previewDomain: '' },
  css: ['~/assets/main.css'],
  app: { head: { meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }] } },
  nitro: { preset: 'node-server' },
});
