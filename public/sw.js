const CACHE_NAME = 'pixblix-shell-v12'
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

    // Next.js also lists client chunks inside streamed RSC payloads, not only
    // ordinary script/link tags. Capture every same-origin static asset URL.
    const assets = new Set()
    for (const html of pageHtml) {
      const candidates = [
        ...[...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((match) => match[1]),
        ...[...html.matchAll(/\/_next\/static\/[^"'\\s<>]+/g)].map((match) => match[0]),
      ]
      for (const candidate of candidates) {
        try {
          const asset = new URL(candidate.replaceAll('\\u0026', '&'), self.location.origin)
          if (asset.origin === self.location.origin && asset.pathname.startsWith('/_next/static/')) {
            assets.add(asset.href)
          }
        } catch { /* Ignore malformed asset references. */ }
      }
    }

    const assetResults = await Promise.allSettled([
      ...[...assets].map(async (asset) => {
        const response = await fetch(asset, { cache: 'reload' })
        if (!response.ok) throw new Error(`Could not cache ${asset}: ${response.status}`)
        await cache.put(asset, response)
      }),
      ...APP_SHELL.filter((path) => !CORE_ROUTES.includes(path)).map(async (path) => {
        const response = await fetch(path, { cache: 'reload' })
        if (response.ok) await cache.put(path, response)
      }),
    ])
    const failedAssets = assetResults.filter((result) => result.status === 'rejected').length
    if (failedAssets) console.warn(`Pixblix offline cache: ${failedAssets} asset(s) could not be cached.`)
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
