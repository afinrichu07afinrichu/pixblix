'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ExternalLink, LoaderCircle, RefreshCw, ShieldAlert, X } from 'lucide-react'

export function normalizeWebUrl(value: string): string | null {
  const input = value.trim()
  if (!input) return null

  try {
    const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function openExternalWebUrl(value: string) {
  const safeUrl = normalizeWebUrl(value)
  if (!safeUrl) return

  if (window.top && window.top !== window) {
    try {
      window.top.location.href = safeUrl
    } catch {
      window.open(safeUrl, '_blank', 'noopener,noreferrer')
    }
    return
  }

  window.open(safeUrl, '_blank', 'noopener,noreferrer')
}

export function InAppBrowser({ url, onClose }: { url: string; onClose: () => void }) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [address, setAddress] = useState(url)
  const [frameUrl, setFrameUrl] = useState(url)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [loading, setLoading] = useState(true)
  const [addressError, setAddressError] = useState('')

  useEffect(() => {
    setAddress(url)
    setFrameUrl(url)
    setLoading(true)
    setAddressError('')
  }, [url])

  function navigate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const safeUrl = normalizeWebUrl(address)
    if (!safeUrl) {
      setAddressError('Enter a valid HTTP or HTTPS website address.')
      return
    }
    setAddressError('')
    setAddress(safeUrl)
    setFrameUrl(safeUrl)
    setLoading(true)
  }

  function goBack() {
    try {
      iframeRef.current?.contentWindow?.history.back()
    } catch {
      setAddressError('Back navigation is blocked for this website. Use the website’s own navigation or open it in a new tab.')
    }
  }

  function openExternal() {
    openExternalWebUrl(frameUrl)
  }

  return (
    <div className="in-app-browser-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="in-app-browser" role="dialog" aria-modal="true" aria-labelledby="browser-title">
        <header className="browser-toolbar">
          <div className="browser-brand"><span className="browser-brand-mark" aria-hidden="true">P</span><div><h2 id="browser-title">Pixblix Web</h2><span>Sandboxed in-app view</span></div></div>
          <button className="browser-close" type="button" aria-label="Close browser" onClick={onClose}><X size={19}/></button>
          <div className="browser-controls">
            <button className="browser-icon-button" type="button" aria-label="Go back" title="Go back" onClick={goBack}><ArrowLeft size={17}/></button>
            <button className="browser-icon-button" type="button" aria-label="Reload page" title="Reload page" onClick={() => { setLoading(true); setReloadVersion((version) => version + 1) }}><RefreshCw size={16}/></button>
            <form className="browser-address-form" onSubmit={navigate}>
              <label className="sr-only" htmlFor="pixblix-browser-address">Website address</label>
              <input id="pixblix-browser-address" value={address} onChange={(event) => { setAddress(event.target.value); setAddressError('') }} autoComplete="url" spellCheck={false}/>
              <button type="submit">Go</button>
            </form>
          <button className="browser-external" type="button" aria-label="Open current website in a new tab" onClick={openExternal}><ExternalLink size={15}/><span>Open externally</span></button>
        </div>
        {addressError && <p className="browser-address-error" role="alert">{addressError}</p>}
      </header>
      <div className="browser-frame-wrap">
        {loading && <div className="browser-loading" role="status"><LoaderCircle size={18}/> Loading website…</div>}
        <iframe
          key={`${frameUrl}:${reloadVersion}`}
          ref={iframeRef}
          title={`Website view: ${frameUrl}`}
          src={frameUrl}
          sandbox="allow-scripts allow-forms allow-popups"
          referrerPolicy="no-referrer"
          onLoad={() => setLoading(false)}
        />
        <div className="browser-security-note"><ShieldAlert size={14}/><span>Some sites block embedded viewing. Open the page in a new tab if it does not load.</span><button className="browser-open-external" type="button" onClick={openExternal}>Open in new tab</button></div>
      </div>
      </section>
    </div>
  )
}
