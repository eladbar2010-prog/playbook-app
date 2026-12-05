/* Service worker: the whole app is cached, so it opens and works fully offline (on the field).
 * BUMP CACHE_VERSION ON EVERY DEPLOY. The browser sees the changed sw.js, installs the new version in the
 * background and the page shows "New version available – tap to refresh" (js/pwa.js); tapping it
 * activates the new version and reloads. Add every new app file to FILES (a test checks the list).
 * Only runs over http(s); opened from file:// the app works without it.
 */
'use strict';
const CACHE_VERSION = 'v5';
const CACHE = 'playbook-' + CACHE_VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.json',
  'icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'css/styles.css',
  'js/i18n.js',
  'js/data/formations.js',
  'js/data/motions.js',
  'js/data/concepts.js',
  'js/data/calls.js',
  'js/data/glossary.js',
  'js/data/defense.js',
  'js/data/ol-rules.js',
  'js/engine.js',
  'js/concepts/run.js',
  'js/concepts/pass.js',
  'js/concepts/line.js',
  'js/field.js',
  'js/util.js',
  'js/glossary.js',
  'js/quiz/quiz.js',
  'js/quiz/q-job.js',
  'js/quiz/q-picture.js',
  'js/quiz/q-spot.js',
  'js/quiz/q-draw.js',
  'js/quiz/q-who.js',
  'js/app.js',
  'js/pwa.js'
];

// Install: download every file fresh (skip the HTTP cache) into this version's cache.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

// Activate: drop the caches of older versions, take over open pages.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('playbook-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// The page asks the waiting new version to take over (the user tapped the banner).
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

// Cache first: the app never needs the network once installed. Page loads always get index.html.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('index.html', { cacheName: CACHE }).then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then(r => r || fetch(req)));
});
