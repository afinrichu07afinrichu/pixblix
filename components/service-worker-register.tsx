'use client'

import { useEffect } from 'react'

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    let disposed = false

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        })
        if (!disposed) {
          await registration.update().catch(() => undefined)
        }
      } catch (error) {
        console.error('Pixblix service worker registration failed:', error)
      }
    }

    void register()
    window.addEventListener('pageshow', register)

    return () => {
      disposed = true
      window.removeEventListener('pageshow', register)
    }
  }, [])

  return null
}
