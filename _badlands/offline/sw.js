/* built by _badlands/build.py from _badlands/offline. Do not edit.
   All it does: when the page cannot be fetched because there is no internet, it says so in the game's own words, in place of the browser's error page. Meta's store asks for that
   (VRC.Quest.Functional.7). It keeps no copy of anything, so it can never show something old, and everything but the page itself goes past it */
const PAGE = %PAGE%;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.navigationPreload ? self.registration.navigationPreload.enable() : 0));     /* or the page would wait until this is awake */
self.addEventListener('fetch', e => { if (e.request.mode !== 'navigate') return; e.respondWith((async () => {
  try { return await e.preloadResponse || await fetch(e.request); } catch (x) { return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } }); } })()); });
