const CACHE_NAME = 'pixblix-shell-v3'
const APP_SHELL = ['/', '/games', '/downloads', '/manifest.json', '/icon.svg']
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)))
  self.skipWaiting()
})
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('pixblix-') && key !== CACHE_NAME).map((key) => caches.delete(key)))))
  self.clients.claim()
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)) }
      return response
    }).catch(async () => (await caches.match(request)) || (url.pathname === '/games' ? caches.match('/games') : url.pathname === '/downloads' ? caches.match('/downloads') : caches.match('/'))))
    return
  }
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)) }
      return response
    })))
    return
  }
  if (APP_SHELL.includes(url.pathname)) event.respondWith(caches.match(request).then((cached) => cached || fetch(request)))
})
