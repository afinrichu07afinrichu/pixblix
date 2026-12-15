const CACHE_NAME = 'pixblix-shell-v10'
const CORE_ROUTES = ['/', '/games', '/search']
const APP_SHELL = [...CORE_ROUTES, '/downloads', '/manifest.json', '/icon.svg', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    const pageHtml = []

    // Core pages are mandatory: do not activate an offline shell without them.
    for (const path of CORE_ROUTES) {
      const response = await fetch(path, { cache: 'reload' })
      if (!response.ok) throw new Error(`Could not precache ${path}: ${response.status}`)
      await cache.put(path, response.clone())
      pageHtml.push(await response.text())
    }

    // Cache the JS/CSS chunks referenced by the cached HTML so the app can hydrate offline.
    const assets = new Set()
    for (const html of pageHtml) {
      const matches = html.matchAll(/(?:src|href)=["']([^"']+)["']/g)
      for (const match of matches) {
        try {
          const asset = new URL(match[1], self.location.origin)
          if (asset.origin === self.location.origin && asset.pathname.startsWith('/_next/static/')) assets.add(asset.href)
        } catch { /* Ignore malformed asset references. */ }
      }
    }

    await Promise.allSettled([
      ...[...assets].map((asset) => cache.add(asset)),
      ...APP_SHELL.filter((path) => !CORE_ROUTES.includes(path)).map((path) => cache.add(path)),
    ])
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys
      .filter((key) => key.startsWith('pixblix-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  // Search API: refresh from the network when available, then serve the exact
  // previously cached query/category offline.
  if (url.pathname === '/api/search') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME)
      try {
        const response = await fetch(request)
        if (response.ok) await cache.put(request, response.clone())
        return response
      } catch {
        return (await cache.match(request)) || Response.error()
      }
    })())
    return
  }

  if (url.pathname.startsWith('/api/')) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME)
          await cache.put(request, response.clone())
        }
        return response
      } catch {
        const cache = await caches.open(CACHE_NAME)
        const normalizedPath = url.pathname.length > 1 ? (url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname) : url.pathname
        return (await cache.match(request))
          || (await cache.match(url.pathname))
          || (await cache.match(normalizedPath))
          || (await cache.match('/'))
      }
    })())
    return
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith((async () => {
      const cached = await caches.match(request)
      if (cached) return cached
      try {
        const response = await fetch(request)
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME)
          await cache.put(request, response.clone())
        }
        return response
      } catch {
        return Response.error()
      }
    })())
    return
  }

  if (APP_SHELL.includes(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(request)
      if (cached) return cached
      return fetch(request)
    })())
  }
})
