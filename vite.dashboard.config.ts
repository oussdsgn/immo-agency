import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import pkg from './package.json' with { type: 'json' }

/**
 * Content-Security-Policy for the built dashboard (GitHub Pages cannot send
 * headers, so it ships as a <meta>). Only the page's own scripts run, and the
 * page only talks to Firebase: an injected script could neither load nor send
 * data elsewhere. The local emulator host is allowed when building against it.
 */
function contentSecurityPolicy(): Plugin {
  const emulator = process.env.VITE_FIREBASE_EMULATOR
  const connect = [
    "'self'",
    'https://firestore.googleapis.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    ...(emulator ? [`http://${emulator}:8080`, `http://${emulator}:9099`, `ws://${emulator}:8080`] : []),
  ]
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connect.join(' ')}`,
    'frame-src https://immo-agency-53c66.firebaseapp.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }],
  }
}

/** Agency dashboard: separate web app sharing the design system and domain code in src/. */
export default defineConfig({
  root: fileURLToPath(new URL('./dashboard', import.meta.url)),
  // GitHub Pages serves the dashboard under /<repo>/; set DASHBOARD_BASE there.
  base: process.env.DASHBOARD_BASE ?? '/',
  envDir: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@dash': fileURLToPath(new URL('./dashboard/src', import.meta.url)),
    },
  },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { host: true, port: 5180 },
  build: { outDir: fileURLToPath(new URL('./dist-dashboard', import.meta.url)), emptyOutDir: true },
})
