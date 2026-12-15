'use client'

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import useSWR from 'swr'
import useSWRMutation from 'swr/mutation'
import { useSearchParams } from 'next/navigation'
import { ArrowDownToLine, ArrowLeft, ArrowRight, AudioLines, BrainCircuit, Check, Clock3, Flame, Focus, Globe2, History, Image as ImageIcon, Mic, Moon, Newspaper, Play, Search, Settings2, ShieldCheck, Sparkles, Sun, X } from 'lucide-react'
import { PixblixLogo } from '@/components/pixblix-logo'
import { HomeCommandCenter, quickLaunchApps } from '@/components/widgets/home-command-center'
import type { SearchResponse, SearchTab } from '@/types/search'
import { LANGUAGE_OPTIONS, messages, type LanguageCode } from '@/lib/localization'
import { AccountAccess } from '@/components/account-access'
import { InAppBrowser, normalizeWebUrl, openExternalWebUrl } from '@/components/in-app-browser'
import { NeuralIdModal, type NeuralProfile } from '@/components/neural-id'
import PixblixGames from '@/components/pixblix-games'

const trending = ['AI Processors', 'Space Exploration', 'Quantum Computing', 'Global Tech News']
const externalAccountDomains = ['google.com', 'youtube.com', 'chatgpt.com', 'openai.com', 'github.com', 'play.google.com', 'apps.apple.com', 'f-droid.org']
const fetcher = async (url: string): Promise<SearchResponse> => { const response = await fetch(url); if (!response.ok) throw new Error('Search is temporarily unavailable'); return response.json() }

function readHistory() { try { return JSON.parse(localStorage.getItem('pixblix-history') || '[]') as string[] } catch { return [] } }
function saveQuery(query: string) { try { const next = [query, ...readHistory().filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 8); localStorage.setItem('pixblix-history', JSON.stringify(next)) } catch { /* Browser storage may be disabled. */ } }

export default function PixblixApp() {
  const params = useSearchParams()
  const queryParam = params.get('q')?.trim() || ''
  const tabParam = (params.get('tab') || 'web') as SearchTab
  const resultMode = Boolean(queryParam)
  const [value, setValue] = useState(queryParam)
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light' | 'ocean' | 'graphite'>('dark')
  const [language, setLanguage] = useState<LanguageCode>('en')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [ghostMode, setGhostMode] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [demoVisible, setDemoVisible] = useState(true)
  const [installPrompt, setInstallPrompt] = useState<Event & { prompt?: () => Promise<void> } | null>(null)
  const [isOnline, setIsOnline] = useState(true)
  const [profile, setProfile] = useState<NeuralProfile | null>(null)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [browserUrl, setBrowserUrl] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const activeTab: SearchTab = ['web', 'app', 'image', 'news', 'video', 'place'].includes(tabParam) ? tabParam : 'web'
  const copy = messages[language]
  const tabLabels: Record<SearchTab, string> = { web: 'Web', app: 'Apps', image: copy.images, news: copy.news, video: copy.videos, place: 'Places' }
  const requestedStart = Number(params.get('start') || 1)
  const resultStart = Number.isInteger(requestedStart) ? Math.min(Math.max(requestedStart, 1), 91) : 1
  const { data, error, isLoading } = useSWR(resultMode ? `/api/search?q=${encodeURIComponent(queryParam)}&type=${activeTab}&start=${resultStart}` : null, fetcher, { revalidateOnFocus: false, keepPreviousData: true })
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setCommandPaletteOpen((open) => !open) }
      if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes((event.target as HTMLElement)?.tagName)) { event.preventDefault(); inputRef.current?.focus() }
      if (event.key === 'Escape') { setHistoryOpen(false); setListening(false); setBrowserUrl(null); setSuggestionsOpen(false); setCommandPaletteOpen(false) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('pixblix-neural-id') || 'null') as Partial<NeuralProfile> | null
      if (stored && typeof stored.name === 'string' && ['cyan', 'violet', 'gold', 'blue'].includes(stored.color || '')) {
        setProfile({ name: stored.name.slice(0, 32), email: typeof stored.email === 'string' ? stored.email.slice(0, 254) : '', color: stored.color as NeuralProfile['color'], guest: stored.guest === true })
      } else {
        setProfile(null)
      }
    } catch {
      setProfile(null)
    }
    if (new URL(window.location.href).searchParams.get('profile') === '1') setProfileModalOpen(true)
  }, [])

  useEffect(() => {
    const updateNetwork = () => setIsOnline(navigator.onLine)
    updateNetwork()
    window.addEventListener('online', updateNetwork)
    window.addEventListener('offline', updateNetwork)
    return () => { window.removeEventListener('online', updateNetwork); window.removeEventListener('offline', updateNetwork) }
  }, [])

  useEffect(() => {
    setValue(queryParam)
    setHistory(readHistory())
    const savedTheme = localStorage.getItem('pixblix-theme')
    if (savedTheme === 'light' || savedTheme === 'ocean' || savedTheme === 'graphite') { setTheme(savedTheme); document.documentElement.classList.add(savedTheme === 'light' ? 'light' : `theme-${savedTheme}`) }
    const savedLanguage = document.cookie.split('; ').find((item) => item.startsWith('pixblix-language='))?.split('=')[1] as LanguageCode | undefined
    if (savedLanguage && LANGUAGE_OPTIONS.some((option) => option.code === savedLanguage)) { setLanguage(savedLanguage); document.documentElement.lang = savedLanguage; document.documentElement.dir = 'ltr' }
    const onInstall = (event: Event) => { event.preventDefault(); setInstallPrompt(event as Event & { prompt?: () => Promise<void> }) }
    window.addEventListener('beforeinstallprompt', onInstall)
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    return () => window.removeEventListener('beforeinstallprompt', onInstall)
  }, [queryParam])

  const suggestions = useMemo(() => {
    const text = value.trim().toLowerCase()
    const local = history.filter((item) => !text || item.toLowerCase().includes(text))
    const popular = trending.filter((item) => !text || item.toLowerCase().includes(text))
    return [...new Set([...local, ...popular])].slice(0, 5)
  }, [value, history])

  function search(forced?: string, tab: SearchTab = 'web') {
    const term = (forced ?? value).trim()
    if (!term) { inputRef.current?.focus(); return }
    if (!ghostMode) saveQuery(term)
    window.location.assign(`/search?q=${encodeURIComponent(term)}&tab=${tab}`)
  }
  function applyTheme(next: 'dark' | 'light' | 'ocean' | 'graphite') {
    setTheme(next)
    document.documentElement.classList.remove('light', 'theme-ocean', 'theme-graphite')
    if (next !== 'dark') document.documentElement.classList.add(next === 'light' ? 'light' : `theme-${next}`)
    localStorage.setItem('pixblix-theme', next)
  }
  function switchTheme() {
    const themes = ['dark', 'light', 'ocean', 'graphite'] as const
    applyTheme(themes[(themes.indexOf(theme) + 1) % themes.length])
  }
  function changeLanguage(next: LanguageCode) {
    setLanguage(next)
    document.documentElement.lang = next
    document.documentElement.dir = 'ltr'
    document.cookie = `pixblix-language=${next}; Max-Age=31536000; Path=/; SameSite=Lax`
  }
  async function burnLocalData() {
    if (!window.confirm(`${copy.clearData}? ${copy.clearDataHelp}`)) return
    for (const key of Object.keys(localStorage)) if (key.startsWith('pixblix-')) localStorage.removeItem(key)
    sessionStorage.clear()
    const cacheNames = await caches.keys().catch(() => [])
    await Promise.all(cacheNames.filter((name) => name.startsWith('pixblix-')).map((name) => caches.delete(name)))
    window.location.reload()
  }
  function startVoice() {
    const SpeechRecognition = (window as Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition || (window as Window & { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition
    if (!SpeechRecognition) { window.alert('Voice search is not supported by this browser. Try a browser with Web Speech API support.'); return }
    const recognition = new SpeechRecognition()
    recognition.lang = navigator.language || 'en-US'
    recognition.interimResults = false
    recognition.onresult = (event) => { const text = event.results[0]?.[0]?.transcript; if (text) { setValue(text); setListening(false); search(text, activeTab) } }
    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)
    setListening(true)
    recognition.start()
  }
  async function install() { if (installPrompt?.prompt) { await installPrompt.prompt(); setInstallPrompt(null) } else window.alert('To install Pixblix, open your browser menu and choose “Add to Home Screen” or “Install app”.') }
  function openTab(tab: SearchTab) { window.location.assign(`/search?q=${encodeURIComponent(queryParam)}&tab=${tab}`) }
  function runQuickSearch(tab: SearchTab, fallback: string) { setCommandPaletteOpen(false); search(value || fallback, tab) }
  function openInApp(rawUrl: string) {
    const safeUrl = normalizeWebUrl(rawUrl)
    if (!safeUrl) return
    const hostname = new URL(safeUrl).hostname
    if (externalAccountDomains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))) {
      openExternalWebUrl(safeUrl)
      setCommandPaletteOpen(false)
      setSuggestionsOpen(false)
      return
    }
    setBrowserUrl(safeUrl)
    setCommandPaletteOpen(false)
    setSuggestionsOpen(false)
  }
  function saveProfile(next: NeuralProfile) {
    const colors: NeuralProfile['color'][] = ['cyan', 'violet', 'gold', 'blue']
    const safeProfile: NeuralProfile = {
      name: next.name.trim().slice(0, 32) || 'Guest',
      email: next.email.trim().slice(0, 254),
      color: colors.includes(next.color) ? next.color : 'cyan',
      guest: next.guest === true,
    }
    setProfile(safeProfile)
    try { localStorage.setItem('pixblix-neural-id', JSON.stringify(safeProfile)) } catch { /* Profile remains available for this session. */ }
    setProfileModalOpen(false)
  }
  function continueAsGuest() { saveProfile({ name: 'Guest', email: '', color: 'cyan', guest: true }) }

  return <main className="app-shell">
    <header className={`site-header ${resultMode ? 'results-header' : ''}`}>
      {resultMode ? <div className="results-head-inner">
        <PixblixLogo compact />
        <div className="search-wrap results-search"><SearchForm value={value} setValue={setValue} search={search} searchTab={activeTab} inputRef={inputRef} suggestions={suggestions} suggestionsOpen={suggestionsOpen} setSuggestionsOpen={setSuggestionsOpen} startVoice={startVoice} placeholder={copy.searchPlaceholder}/></div>
        <div className="result-actions"><a className="nav-link" href="/games">Games</a><a className="nav-link" href="/downloads">Downloads</a><LanguagePicker language={language} label={copy.language} onChange={changeLanguage}/><button className="icon-button" aria-label="Open quick actions" onClick={() => setCommandPaletteOpen(true)}><Sparkles size={17}/></button><button className={`icon-button ${ghostMode ? 'privacy-on' : ''}`} aria-label="Toggle Ghost Privacy Shield" aria-pressed={ghostMode} onClick={() => setGhostMode(!ghostMode)}><ShieldCheck size={17}/></button><button className="icon-button" aria-label="Instant Burn local data" onClick={() => void burnLocalData()}><Flame size={17}/></button><button className="icon-button" aria-label="Search history" onClick={() => { setHistory(readHistory()); setHistoryOpen(true) }}><History size={17}/></button><button className="icon-button" aria-label={copy.settings} onClick={() => setSettingsOpen(true)}><Settings2 size={17}/></button><AccountAccess profile={profile} onClick={() => setProfileModalOpen(true)}/><button className="icon-button" aria-label="Toggle color theme" onClick={switchTheme}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button></div>
      </div> : <><div className={`system-status ${isOnline ? "network-online" : "network-offline"}`}><span className="status-dot"/> PIXBLIX CORE v1.0 <span aria-hidden="true">•</span> {isOnline ? "ONLINE" : "OFFLINE"}</div><nav className="nav-actions" aria-label="Quick links"><a className="nav-link" href="/games">Games</a><a className="nav-link" href="/downloads">Downloads</a><LanguagePicker language={language} label={copy.language} onChange={changeLanguage}/><button className="nav-link" onClick={() => search(value || 'AI art', 'image')}>{copy.images}</button><button className="nav-link" onClick={() => search(value || 'Global technology news', 'news')}>{copy.news}</button><button className="nav-link" onClick={() => search(value || 'Technology documentaries', 'video')}>{copy.videos}</button><button className="icon-button" aria-label={copy.quickActions} onClick={() => setCommandPaletteOpen(true)}><Sparkles size={17}/></button><button className={`icon-button ${ghostMode ? 'privacy-on' : ''}`} aria-label="Toggle Ghost Privacy Shield" aria-pressed={ghostMode} onClick={() => setGhostMode(!ghostMode)}><ShieldCheck size={17}/></button><button className="icon-button" aria-label="Instant Burn local data" onClick={() => void burnLocalData()}><Flame size={17}/></button><button className="icon-button" aria-label="Toggle focus mode" aria-pressed={focusMode} onClick={() => setFocusMode(!focusMode)}><Focus size={17}/></button><button className="icon-button" aria-label={copy.settings} onClick={() => setSettingsOpen(true)}><Settings2 size={17}/></button><button className="icon-button" aria-label="Search history" onClick={() => { setHistory(readHistory()); setHistoryOpen(true) }}><History size={17}/></button><AccountAccess profile={profile} onClick={() => setProfileModalOpen(true)}/><button className="icon-button" aria-label="Toggle color theme" onClick={switchTheme}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button></nav></>}
    </header>

    {!resultMode ? <><section className={`hero ${focusMode ? 'focus-mode' : ''}`} aria-labelledby="hero-title">
      <div className="hero-logo"><PixblixLogo/></div>
      <div className="hero-kicker"><span className="status-dot"/> {copy.heroLabel}</div>
      <h1 className="hero-title" id="hero-title">{copy.heroLead} <span>{copy.heroAccent}</span></h1>
      <p className="hero-copy">{copy.heroCopy}</p>
      <div className="search-wrap"><SearchForm value={value} setValue={setValue} search={search} searchTab="web" inputRef={inputRef} suggestions={suggestions} suggestionsOpen={suggestionsOpen} setSuggestionsOpen={setSuggestionsOpen} startVoice={startVoice} placeholder={copy.searchPlaceholder}/></div>
      <WebAddressForm onOpen={openInApp} onSearch={(query) => search(query)}/>
      <div className="button-row"><button className="action-button primary" onClick={() => search()}><Search size={16}/> {copy.searchButton}</button><button className="action-button" onClick={() => search(trending[Math.floor(Math.random() * trending.length)])}><Sparkles size={16}/> {copy.luckyButton}</button></div>
      {!focusMode && <div className="trending"><div className="trending-label">{copy.trending}</div>{trending.map((item) => <button className="trend-chip" key={item} onClick={() => search(item)}>{item}</button>)}</div>}
    </section>{!focusMode && <><HomeCommandCenter onSearch={(query) => search(query)} onOpen={openInApp} /><QuickAnswerAssistant onOpen={openInApp}/></>}</> : <section className="results-body">
      <nav className="tab-row" aria-label="Search categories">{(['web','app','image','news','video','place'] as SearchTab[]).map((tab) => <button key={tab} className={`tab-link ${activeTab === tab ? 'active' : ''}`} aria-current={activeTab === tab ? 'page' : undefined} onClick={() => openTab(tab)}>{tabLabels[tab]}</button>)}</nav>
      <div className="results-meta"><span>{data?.totalResults || 'Searching the digital world'} results {activeTab === 'web' ? 'from public sources ' : ''}for <strong>“{queryParam}”</strong>{data?.demo && <span className="demo-pill" style={{marginLeft:10}}>DEMO MODE</span>}</span><span>{data ? `${Number(data.searchTime).toFixed(2)}s via public sources` : 'Public sources'}</span></div>
      {isLoading && <div className="result-column" aria-label="Loading search results">{[0,1,2].map((i) => <div className="loading-card" key={i}><div className="skeleton" style={{width:'32%'}}/><div className="skeleton" style={{width:'66%',height:22}}/><div className="skeleton" style={{width:'90%'}}/><div className="skeleton" style={{width:'75%'}}/></div>)}</div>}
      {error && <div className="empty-note" role="alert">Search could not be completed right now. Please try again.</div>}
      {data && !isLoading && <SearchResults data={data} tab={activeTab} query={queryParam} start={resultStart} onOpen={openInApp} />}
    </section>}

    {!isOnline && <section className="offline-games-panel" aria-live="polite"><div className="offline-games-notice"><strong>You're offline — play Pixblix games</strong><p>These built-in games work without an internet connection.</p></div><PixblixGames /></section>}

    <footer className="page-footer"><div className="footer-links"><span>© 2026 Pixblix</span><button className="text-button" onClick={() => window.alert(copy.heroCopy)}>{copy.about}</button><button className="text-button" onClick={() => window.alert(copy.historyHelp)}>{copy.privacyLink}</button><button className="text-button" onClick={() => setSettingsOpen(true)}>{copy.settings}</button><button className="text-button" onClick={install}><ArrowDownToLine size={13} style={{display:'inline',verticalAlign:'middle',marginRight:5}}/>{copy.install}</button></div>{demoVisible && data?.demo && <div className="demo-pill"><span className="status-dot" style={{background:'var(--gold)',boxShadow:'none'}}/> Demo search results <button aria-label="Dismiss demo notice" onClick={() => setDemoVisible(false)}><X size={12}/></button></div>}</footer>

    {commandPaletteOpen && <Modal title={copy.quickActions} close={() => setCommandPaletteOpen(false)}><p className="command-hint">Jump to a search mode or control Pixblix without leaving the keyboard.</p><div className="command-groups"><section className="command-group" aria-label="Search modes"><div className="command-group-title">{copy.searchModes}</div><button className="command-item" onClick={() => runQuickSearch('web', 'AI Processors')}><Globe2 size={17}/><span><strong>Search the web</strong><small>Explore pages and answers</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => runQuickSearch('image', 'AI art')}><ImageIcon size={17}/><span><strong>Search images</strong><small>Find visual inspiration</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => runQuickSearch('news', 'Global technology news')}><Newspaper size={17}/><span><strong>Search news</strong><small>Read the latest stories</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => runQuickSearch('video', 'Technology documentaries')}><Play size={17}/><span><strong>Search videos</strong><small>Discover video results</small></span><kbd>↵</kbd></button></section><section className="command-group" aria-label="Workspace actions"><div className="command-group-title">WORKSPACE</div><button className="command-item" onClick={() => { setCommandPaletteOpen(false); setHistory(readHistory()); setHistoryOpen(true) }}><History size={17}/><span><strong>Open search history</strong><small>Return to a recent query</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => { setCommandPaletteOpen(false); setFocusMode(!focusMode) }}><Focus size={17}/><span><strong>{focusMode ? 'Exit focus mode' : 'Toggle focus mode'}</strong><small>{focusMode ? 'Show your digital desk again' : 'Hide distractions'}</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => { setCommandPaletteOpen(false); switchTheme() }}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}<span><strong>Switch to {theme === 'dark' ? 'light' : 'dark'} theme</strong><small>Change the page appearance</small></span><kbd>↵</kbd></button></section></div><p className="command-footer"><kbd>Esc</kbd> to close <span><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd> to toggle</span></p></Modal>}
    {settingsOpen && <Modal title={copy.settings} close={() => setSettingsOpen(false)}><div className="settings-panel"><p className="settings-description">{copy.settingsDescription}</p><section className="settings-section"><div><h3>{copy.language}</h3><p>{copy.languageHelp}</p></div><LanguagePicker language={language} label={copy.language} onChange={changeLanguage}/></section><section className="settings-section settings-theme-section"><div><h3>{copy.appearance}</h3><p>{copy.themeHelp}</p></div><div className="theme-options" role="group" aria-label={copy.appearance}>{(['dark','light','ocean','graphite'] as const).map((choice) => <button type="button" key={choice} className={`theme-choice ${theme === choice ? 'active' : ''}`} aria-pressed={theme === choice} onClick={() => applyTheme(choice)}>{copy[choice]}</button>)}</div></section><section className="settings-section"><div><h3>{copy.focus}</h3><p>{copy.focusHelp}</p></div><button type="button" className="settings-toggle" aria-pressed={focusMode} onClick={() => setFocusMode(!focusMode)}>{focusMode ? 'On' : 'Off'}</button></section><section className="settings-section"><div><h3>{copy.privacy}</h3><p>{copy.privacyHelp}</p></div><button type="button" className="settings-toggle" aria-pressed={ghostMode} onClick={() => setGhostMode(!ghostMode)}>{ghostMode ? 'On' : 'Off'}</button></section><section className="settings-section"><div><h3>{copy.history}</h3><p>{copy.historyHelp}</p></div><div className="settings-actions"><button type="button" className="action-button" onClick={() => { setHistory(readHistory()); setHistoryOpen(true); setSettingsOpen(false) }}>{copy.openHistory}</button><button type="button" className="text-button" onClick={() => { localStorage.removeItem('pixblix-history'); setHistory([]) }}>{copy.clearHistory}</button></div></section><section className="settings-section settings-danger"><div><h3>{copy.clearData}</h3><p>{copy.clearDataHelp}</p></div><button type="button" className="action-button" onClick={() => void burnLocalData()}>{copy.clearData}</button></section></div></Modal>}
    {historyOpen && <Modal title={copy.history} close={() => setHistoryOpen(false)}><p className="hero-copy" style={{fontSize:12,marginBottom:12}}>{copy.historyHelp}</p>{history.length ? history.map((item) => <div className="history-row" key={item}><button onClick={() => search(item)}>{item}</button><Clock3 size={14} color="var(--muted-foreground)"/></div>) : <div className="empty-note">Your searches will appear here.</div>}<button className="text-button" style={{marginTop:16}} onClick={() => { localStorage.removeItem('pixblix-history'); setHistory([]) }}>{copy.clearHistory}</button></Modal>}
    {listening && <Modal title="Listening for your search" close={() => setListening(false)}><div className="listening"><div className="soundwave" aria-label="Microphone listening">{Array.from({length:9},(_,i)=><i key={i}/>)}</div><p style={{margin:0,color:'var(--muted-foreground)'}}>Speak now. Pixblix is listening.</p><button className="action-button" onClick={() => setListening(false)}>Cancel</button></div></Modal>}
    {profileModalOpen && <NeuralIdModal initialProfile={profile} onSave={saveProfile} onGuest={continueAsGuest} onClose={profile ? () => setProfileModalOpen(false) : undefined}/>}
    {browserUrl && <InAppBrowser url={browserUrl} onClose={() => setBrowserUrl(null)}/>}
  </main>
}

type SpeechRecognitionLike = { lang: string; interimResults: boolean; onresult: (event: {results: ArrayLike<ArrayLike<{transcript:string}>>}) => void; onerror: () => void; onend: () => void; start: () => void }
function LanguagePicker({language,label,onChange}:{language:LanguageCode;label:string;onChange:(language:LanguageCode)=>void}) {
  return <label className="language-picker" title={label}><Globe2 size={15}/><span>{language.toUpperCase()}</span><select aria-label={label} value={language} onChange={(event)=>onChange(event.target.value as LanguageCode)}>{LANGUAGE_OPTIONS.map((option)=><option value={option.code} key={option.code}>{option.name}</option>)}</select></label>
}
type SearchFormProps = {
  value: string
  setValue: (value: string) => void
  search: (value?: string, tab?: SearchTab) => void
  searchTab: SearchTab
  inputRef: RefObject<HTMLInputElement | null>
  suggestions: string[]
  suggestionsOpen: boolean
  setSuggestionsOpen: (value: boolean) => void
  startVoice: () => void
  placeholder: string
}
function SearchForm({ value, setValue, search, searchTab, inputRef, suggestions, suggestionsOpen, setSuggestionsOpen, startVoice, placeholder }: SearchFormProps) {
  return <form className="search-box" role="search" onSubmit={(event)=>{event.preventDefault();search(value,searchTab)}}>
    <Search className="search-field-icon" size={19}/><input ref={inputRef} className="search-input" value={value} onChange={(event)=>setValue(event.target.value)} onFocus={()=>setSuggestionsOpen(true)} onBlur={()=>window.setTimeout(()=>setSuggestionsOpen(false),140)} aria-label={placeholder} placeholder={placeholder} autoComplete="off"/>
    <div className="search-tools">{value && <button type="button" className="tool-button" aria-label="Clear search" onMouseDown={(event)=>event.preventDefault()} onClick={()=>{setValue('');inputRef.current?.focus()}}><X size={17}/></button>}<button type="button" className="tool-button" aria-label="Voice search" onClick={startVoice}><Mic size={18}/></button></div>
    {suggestionsOpen && suggestions.length > 0 && <div className="search-suggestions"><div className="suggestion-label">{value ? 'Suggestions' : 'Recent & trending'}</div>{suggestions.map((item)=><button type="button" className="suggestion" key={item} onMouseDown={(event)=>event.preventDefault()} onClick={()=>search(item,searchTab)}><History size={15}/>{item}<ArrowRight size={14} style={{marginLeft:'auto'}}/></button>)}</div>}
  </form>
}
function WebAddressForm({ onOpen, onSearch }: { onOpen: (url: string) => void; onSearch: (query: string) => void }) {
  const [address, setAddress] = useState('')
  const [addressError, setAddressError] = useState('')

  function openAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = address.trim()
    if (!input) return

    const isUrl = /^(https?:\/\/|www\.)/i.test(input) || (!/\s/.test(input) && input.includes('.'))
    if (!isUrl) {
      onSearch(input)
      return
    }

    const destination = normalizeWebUrl(input)
    if (!destination) {
      setAddressError('Enter a valid HTTP or HTTPS website address.')
      return
    }
    setAddressError('')
    onOpen(destination)
  }

  return <form className="web-address-form" role="search" aria-label="Open a website or search Pixblix" onSubmit={openAddress}>
    <Globe2 size={17} aria-hidden="true" />
    <label className="sr-only" htmlFor="web-address">Website address or search Pixblix</label>
    <input id="web-address" value={address} onChange={(event) => { setAddress(event.target.value); setAddressError('') }} onKeyDown={(event) => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault() }} placeholder="Enter a URL or search Pixblix" autoComplete="url" />
    <button type="submit" aria-label="Open address"><ArrowRight size={16} /> <span>Go</span></button>
    {addressError && <p className="web-address-error" role="alert">{addressError}</p>}
  </form>
}

function QuickAnswerAssistant({ onOpen }: { onOpen: (url: string) => void }) {
  const [question, setQuestion] = useState('')
  const { trigger, data, error, isMutating } = useSWRMutation<SearchResponse, Error, string, string>(
    '/api/search',
    async (url, { arg }) => {
      const response = await fetch(`${url}?q=${encodeURIComponent(arg)}&type=web`)
      if (!response.ok) throw new Error('Could not find an answer right now.')
      return response.json()
    },
  )

  function ask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const prompt = question.trim()
    if (prompt) void trigger(prompt)
  }

  return <section className="quick-ai" aria-labelledby="quick-ai-title">
    <div className="quick-ai-heading"><span className="quick-ai-icon"><Sparkles size={18}/></span><div><span className="eyebrow">NO API KEY REQUIRED</span><h2 id="quick-ai-title">Ask Pixblix AI</h2></div></div>
    <p className="quick-ai-intro">Get a quick answer from public web references, then open the sources to explore further.</p>
    <form className="quick-ai-form" onSubmit={ask}>
      <label className="sr-only" htmlFor="quick-ai-question">Ask a question</label>
      <input id="quick-ai-question" value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault() }} placeholder="Ask a question…" maxLength={160}/>
      <button type="submit" disabled={!question.trim() || isMutating}>{isMutating ? 'Searching…' : 'Ask'} <ArrowRight size={15}/></button>
    </form>
    {error && <p className="quick-ai-error" role="alert">{error.message}</p>}
    {data && <div className="quick-ai-answer" aria-live="polite"><div className="quick-ai-answer-label">Answer from public sources</div><p>{data.answer}</p>{data.answerSource && <a href={data.answerSource} onClick={(event) => { event.preventDefault(); onOpen(data.answerSource!) }}>Read the reference <ArrowRight size={13}/></a>}{data.results.length > 1 && <div className="quick-ai-sources">{data.results.slice(0, 3).map((result) => <a key={result.link} href={result.link} onClick={(event) => { event.preventDefault(); onOpen(result.link) }}>{result.title}</a>)}</div>}</div>}
  </section>
}

function SearchResults({data,tab,query,start,onOpen}:{data:SearchResponse;tab:SearchTab;query:string;start:number;onOpen:(url:string)=>void}) {
  const normalizedQuery = query.trim().toLowerCase().replace(/^open\s+/, '')
  const currentPage = Math.ceil(start / 10)
  const firstPage = Math.min(Math.max(currentPage - 2, 1), 6)
  const pageNumbers = Array.from({length: Math.min(5, 11 - firstPage)}, (_, index) => firstPage + index)
  const encodedQuery = encodeURIComponent(query)
  const matchingApp = [...quickLaunchApps].sort((a, b) => b.name.length - a.name.length).find(({ name }) => normalizedQuery === name.toLowerCase() || normalizedQuery.startsWith(`${name.toLowerCase()} `))
  if(tab==='app') return <div className="feed-list">{data.results.map((item)=><a className="feed-card" href={item.link} key={item.link} onClick={(event)=>{event.preventDefault();onOpen(item.link)}}><div><img src={item.thumbnail||item.image||'/icon-192.png'} alt="" loading="lazy"/></div><div><div className="feed-source">{item.source || item.displayLink}</div><h3>{item.title}</h3><p>{item.snippet}</p><span className="action-button primary" style={{display:'inline-flex',width:'fit-content',marginTop:8}}>Open app or store <ArrowRight size={14}/></span></div></a>)}</div>
  if(tab==='image') return <div className="image-grid">{data.results.map((item)=><button className="image-card" key={item.link} aria-label={`Open ${item.title} in Pixblix Web`} onClick={()=>onOpen(item.link)}><img src={item.thumbnail||item.image} alt={item.title} loading="lazy"/><div className="image-caption"><span>{item.title}</span><span>HD</span></div></button>)}</div>
  if(tab==='place') return <div className="feed-list">{data.results.map((item)=><a className="feed-card" href={item.link} key={item.link} target="_blank" rel="noopener noreferrer"><div><div className="feed-source">{item.source || 'Map result'}</div><h3>{item.title}</h3><p>{item.snippet}</p><span className="action-button primary" style={{display:'inline-flex',width:'fit-content',marginTop:8}}>View on map <ArrowRight size={14}/></span></div></a>)}</div>
  if(tab==='news'||tab==='video') return <div className="feed-list">{data.results.map((item)=><a className="feed-card" href={item.link} key={item.link} onClick={(event)=>{event.preventDefault();onOpen(item.link)}}><div className={tab==='video'?'video-thumb':''}><img src={item.thumbnail||item.image} alt="" loading="lazy"/>{tab==='video'&&<span className="duration"><Play size={10} style={{display:'inline',verticalAlign:'middle'}}/> {item.duration}</span>}</div><div><div className="feed-source">{item.source} <span style={{color:'var(--muted-foreground)'}}>· {item.publishedAt}</span></div><h3>{item.title}</h3><p>{item.snippet}</p></div></a>)}</div>
  return <div className="result-layout"><div className="result-column">{matchingApp && <section className="ai-card" aria-label={`Open ${matchingApp.name}`}><h2 className="ai-title"><Globe2 size={17}/> Want to use {matchingApp.name}?</h2><p className="ai-answer">These are search results, not the app. Open the official site to sign in, manage accounts, or send messages.</p><a className="action-button primary" style={{width:'fit-content',textDecoration:'none'}} href={matchingApp.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${matchingApp.name} in a new tab`} onClick={(event)=>{if(window.top&&window.top!==window){event.preventDefault();openExternalWebUrl(matchingApp.url)}}}>Open {matchingApp.name} <ArrowRight size={14}/></a></section>}<article className="ai-card"><h2 className="ai-title"><BrainCircuit size={17}/> Pixblix Knowledge Brief</h2><p className="ai-answer">{data.answer}</p><div className="ai-card-foot"><Sparkles size={13}/> Keyless public-source summary · coverage varies{data.answerSource && <><span>·</span><a href={data.answerSource} onClick={(event)=>{event.preventDefault();onOpen(data.answerSource!)}}>Read the source</a></>}</div></article><nav className="search-source-links" aria-label="Search this query on other search engines"><span>Explore more</span><a href={`https://www.google.com/search?q=${encodedQuery}`} target="_blank" rel="noopener noreferrer">Google</a><a href={`https://www.bing.com/search?q=${encodedQuery}`} target="_blank" rel="noopener noreferrer">Bing</a><a href={`https://duckduckgo.com/?q=${encodedQuery}`} target="_blank" rel="noopener noreferrer">DuckDuckGo</a><span>Free public indexes; coverage varies.</span></nav>{data.results.map((item)=><article className="result-item" key={item.link}><div className="result-domain"><span className="favicon"><Globe2 size={13}/></span><span>{item.displayLink}</span><span aria-hidden="true">›</span><span>{query}</span>{item.source && <span className="result-source">{item.source}</span>}</div><a className="result-title" href={item.link} onClick={(event)=>{event.preventDefault();onOpen(item.link)}}>{item.title}</a><p className="result-snippet">{item.snippet}</p></article>)}<h2 className="section-heading">People also ask</h2><div className="question-card">{data.questions.map(({question,answer})=><details key={question}><summary>{question}</summary><p className="question-answer">{answer}</p></details>)}</div><nav className="pagination" aria-label="Pagination">{currentPage > 1 ? <a className="page-number" href={`/search?q=${encodedQuery}&tab=web&start=${(currentPage-2)*10+1}`}><ArrowLeft size={14}/> Prev</a> : <span className="page-number is-disabled" aria-disabled="true"><ArrowLeft size={14}/> Prev</span>}{pageNumbers.map((page)=><a key={page} className={`page-number ${page===currentPage?'active':''}`} aria-current={page===currentPage?'page':undefined} href={`/search?q=${encodedQuery}&tab=web&start=${(page-1)*10+1}`}>{page}</a>)}{currentPage < 10 ? <a className="page-number" href={`/search?q=${encodedQuery}&tab=web&start=${currentPage*10+1}`}>Next <ArrowRight size={14}/></a> : <span className="page-number is-disabled" aria-disabled="true">Next <ArrowRight size={14}/></span>}</nav></div><aside className="knowledge-card"><div className="knowledge-visual" style={{backgroundImage:`url('${data.results[0]?.image}')`}}><h2 className="knowledge-name">{query}</h2></div><div className="knowledge-content"><p className="knowledge-subtitle">Digital world topic · Pixblix overview</p><p className="result-snippet" style={{marginBottom:12}}>{data.answer}</p><div className="fact-row"><span>Explore</span><strong>Ideas & research</strong></div><div className="fact-row"><span>Coverage</span><strong>Public indexes</strong></div><div className="fact-row"><span>Updated</span><strong>Today</strong></div></div></aside></div>
}
function Modal({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}) { return <div className="modal-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)close()}}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-button" aria-label="Close" onClick={close}><X size={16}/></button></div>{children}</section></div> }
