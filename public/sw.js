/* CerebroAegis service worker — offline-first execution.
   The entire app shell + on-device ML runtime is precached, so the
   core screener runs with no internet, cellular data, or Wi-Fi. */

const VERSION = 'ca-v1.10.0';
const SHELL = `${VERSION}-shell`;
const MODELS = `${VERSION}-models`;

const PRECACHE = [
  'index.html',
  'landing.html',
  'auth.html',
  'css/landing.css',
  'js/landing.js', 'js/auth.js',
  'assets/screen-home.webp',
  'assets/screen-results.webp',
  'assets/screen-emergency.webp',
  'assets/screen-eyes.webp',
  'assets/screen-bp.webp',
  'assets/screen-board.webp',
  'manifest.webmanifest',
  'css/styles.css',
  'js/app.js', 'js/i18n.js', 'js/store.js', 'js/ui.js', 'js/api.js',
  'js/face.js', 'js/arm.js', 'js/speech.js', 'js/risk.js',
  'js/balance.js', 'js/eyes.js', 'js/board.js',
  'js/lang/fr.js',
  'js/emergency.js', 'js/tia.js', 'js/wallet.js',
  'vendor/jspdf.umd.min.js',
  'vendor/qrcode.js',
  'vendor/mediapipe/vision_bundle.mjs',
  'vendor/mediapipe/wasm/vision_wasm_internal.js',
  'vendor/mediapipe/wasm/vision_wasm_internal.wasm',
  'vendor/mediapipe/wasm/vision_wasm_nosimd_internal.js',
  'vendor/mediapipe/wasm/vision_wasm_nosimd_internal.wasm',
  'vendor/fonts/manrope-latin-400-normal.woff2',
  'vendor/fonts/manrope-latin-500-normal.woff2',
  'vendor/fonts/manrope-latin-600-normal.woff2',
  'vendor/fonts/manrope-latin-700-normal.woff2',
  'vendor/fonts/manrope-latin-800-normal.woff2',
  'vendor/fonts/fraunces-latin-500-italic.woff2',
  'vendor/fonts/fraunces-latin-600-italic.woff2',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  /* API calls: network only; graceful JSON error offline */
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(
      fetch(e.request).catch(() =>
        new Response(JSON.stringify({ error: 'offline' }), {
          status: 503, headers: { 'Content-Type': 'application/json' },
        })),
    );
    return;
  }

  /* MediaPipe model file (Google CDN): cache-first, pinned after first load
     → the face screener then works forever offline */
  if (url.hostname === 'storage.googleapis.com') {
    e.respondWith(
      caches.open(MODELS).then(async (cache) => {
        const hit = await cache.match(e.request);
        if (hit) return hit;
        const res = await fetch(e.request);
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      }),
    );
    return;
  }

  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

  /* navigations: route to the right cached document offline */
  if (e.request.mode === 'navigate') {
    const doc = url.pathname.startsWith('/app') ? 'index.html'
             : url.pathname.startsWith('/auth') ? 'auth.html'
             : 'landing.html';
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(doc, copy));
          }
          return res;
        })
        .catch(() => caches.match(doc).then((hit) => hit || caches.match('index.html'))),
    );
    return;
  }

  /* App shell assets: cache-first with background refresh */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const refresh = fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || refresh;
    }),
  );
});
