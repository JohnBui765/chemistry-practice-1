/* Elements — offline shell.
   All of the owner's apps share one site (johnbui765.github.io), so they share the browser's cache storage.
   This worker only opens, reads and deletes caches whose names start with PREFIX, and looks files up in its own cache only.
   Bump VERSION after you change any file, or phones keep the old copy. SHELL lists every file of the app.
   A new version installs quietly, then waits: the page shows "A new version of Elements is ready" and only
   takes over when the owner taps Update (the page sends 'skipWaiting'). */
const PREFIX = 'chemistry-practice-1-';
const VERSION = 'elements-v6';
const CACHE = PREFIX + VERSION;
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png',
  './css/app.css',
  './data/body.json',
  './data/elements.json',
  './data/element-uses.json',
  './data/meet.json',
  './data/say.json',
  './data/scene-facts.json',
  './data/uses.json',
  './data/vocabulary.txt',
  './fonts/be-vietnam-pro-latin-400-normal.woff2',
  './fonts/be-vietnam-pro-latin-600-normal.woff2',
  './fonts/be-vietnam-pro-latin-700-normal.woff2',
  './fonts/be-vietnam-pro-vietnamese-400-normal.woff2',
  './fonts/be-vietnam-pro-vietnamese-600-normal.woff2',
  './fonts/be-vietnam-pro-vietnamese-700-normal.woff2',
  './js/engine/core.js',
  './js/engine/elements.js',
  './js/engine/lessons-r3.js',
  './js/engine/lessons-r4.js',
  './js/engine/lessons-r5.js',
  './js/engine/lessons.js',
  './js/engine/srs.js',
  './js/engine/words.js',
  './js/main.js',
  './js/ui/atom.js',
  './js/ui/bondpics.js',
  './js/ui/card.js',
  './js/ui/learn.js',
  './js/ui/practice.js',
  './js/ui/progress.js',
  './js/ui/run.js',
  './js/ui/scenes.js',
  './js/ui/scenes-r6.js',
  './js/ui/elemuses.js',
  './js/ui/table.js',
  './js/ui/ui.js',
  './js/ui/uses.js',
  './js/ui/voice.js',
  './js/ui/words.js',
  './js/ui/worksheets.js'
];

self.addEventListener('install', e => {
  /* cache: 'reload' skips the browser's HTTP cache, so a new CACHE never fills up with the previous release's files */
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Cache first, from this app's own cache only (caches.match would search every app's caches on the site). */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), folder = new URL('./', self.location).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(folder)) return;
  e.respondWith(caches.open(CACHE).then(cache =>
    cache.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => (req.mode === 'navigate' ? cache.match('./index.html') : Response.error())))
  ));
});
