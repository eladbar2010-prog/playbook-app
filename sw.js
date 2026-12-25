/* Service worker: the whole app is cached, so it opens and works fully offline (on the field).
 * BUMP CACHE_VERSION ON EVERY DEPLOY. The browser sees the changed sw.js, installs the new version in the
 * background and the page shows "New version available – tap to refresh" (js/pwa.js); tapping it
 * activates the new version and reloads. Add every new app file to FILES (a test checks the list).
 * Only runs over http(s); opened from file:// the app works without it.
 * Every team's files are listed (teams/<id>/...): ?team=<id> works offline too. Page loads with any
 * query (?team=jv) get the same cached index.html.
 */
'use strict';
const CACHE_VERSION = 'v12';
const CACHE = 'playbook-' + CACHE_VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.json',
  'icon.svg',
  'icons/icon-192.png',
  'assets/icon-180.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'css/styles.css',
  // Shared engine
  'js/team.js',
  'js/i18n.js',
  'js/engine.js',
  'js/field.js',
  'js/util.js',
  'js/glossary.js',
  'js/quiz/quiz.js',
  'js/quiz/q-job.js',
  'js/quiz/q-picture.js',
  'js/quiz/q-spot.js',
  'js/quiz/q-draw.js',
  'js/quiz/q-who.js',
  'js/quiz/q-route.js',
  'js/quiz/q-cover.js',
  'js/folders.js',
  'js/defense.js',
  'js/defense-quiz.js',
  'js/profile.js',
  'js/profile-ui.js',
  'js/app.js',
  'js/pwa.js',
  // Teams
  'teams/index.js',
  'teams/varsity/team.js',
  'teams/varsity/data/strings.js',
  'teams/varsity/data/formations.js',
  'teams/varsity/data/motions.js',
  'teams/varsity/data/concepts.js',
  'teams/varsity/data/calls.js',
  'teams/varsity/data/glossary.js',
  'teams/varsity/data/defense.js',
  'teams/varsity/data/ol-rules.js',
  'teams/varsity/data/defense-book.js',
  'teams/varsity/data/defense-strings.js',
  'teams/varsity/rules/run.js',
  'teams/varsity/rules/pass.js',
  'teams/varsity/rules/line.js',
  'teams/varsity/rules/defense.js',
  'teams/jv/team.js',
  'teams/jv/theme.css',
  'teams/jv/manifest.json',
  'teams/jv/data/strings.js',
  'teams/jv/data/formations.js',
  'teams/jv/data/routes.js',
  'teams/jv/data/defense.js',
  'teams/jv/data/calls.js',
  'teams/jv/data/glossary.js',
  'teams/jv/rules/build.js'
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
