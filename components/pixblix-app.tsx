'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import { useSearchParams } from 'next/navigation'
import { ArrowDownToLine, ArrowLeft, ArrowRight, AudioLines, BrainCircuit, Check, Clock3, Flame, Focus, Globe2, History, Image as ImageIcon, Mic, Moon, Newspaper, Play, Search, Settings2, ShieldCheck, Sparkles, Sun, X } from 'lucide-react'
import { PixblixLogo } from '@/components/pixblix-logo'
import { HomeCommandCenter } from '@/components/widgets/home-command-center'
import type { SearchResponse, SearchTab } from '@/types/search'

const trending = ['AI Processors', 'Space Exploration', 'Quantum Computing', 'Global Tech News']
const labels: Record<SearchTab, string> = { web: 'All', image: 'Images', news: 'News', video: 'Videos' }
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
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [ghostMode, setGhostMode] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [demoVisible, setDemoVisible] = useState(true)
  const [lightbox, setLightbox] = useState<{ image: string; title: string; link: string } | null>(null)
  const [installPrompt, setInstallPrompt] = useState<Event & { prompt?: () => Promise<void> } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const activeTab: SearchTab = ['web', 'image', 'news', 'video'].includes(tabParam) ? tabParam : 'web'
  const { data, error, isLoading } = useSWR(resultMode ? `/api/search?q=${encodeURIComponent(queryParam)}&type=${activeTab}&start=${Number(params.get('start') || 1)}` : null, fetcher, { revalidateOnFocus: false, keepPreviousData: true })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setCommandPaletteOpen((open) => !open) }
      if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes((event.target as HTMLElement)?.tagName)) { event.preventDefault(); inputRef.current?.focus() }
      if (event.key === 'Escape') { setHistoryOpen(false); setListening(false); setLightbox(null); setSuggestionsOpen(false); setCommandPaletteOpen(false) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    setValue(queryParam)
    setHistory(readHistory())
    const savedTheme = localStorage.getItem('pixblix-theme')
    if (savedTheme === 'light') { setTheme('light'); document.documentElement.classList.add('light') }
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
  function switchTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.classList.toggle('light', next === 'light')
    localStorage.setItem('pixblix-theme', next)
  }
  async function burnLocalData() {
    for (const key of Object.keys(localStorage)) if (key.startsWith('pixblix-')) localStorage.removeItem(key)
    sessionStorage.clear()
    const cacheNames = await caches.keys().catch(() => [])
    await Promise.all(cacheNames.filter((name) => name.startsWith('pixblix-')).map((name) => caches.delete(name)))
    setHistory([])
    setHistoryOpen(false)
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

  return <main className="app-shell">
    <header className={`site-header ${resultMode ? 'results-header' : ''}`}>
      {resultMode ? <div className="results-head-inner">
        <PixblixLogo compact />
        <div className="search-wrap results-search"><SearchForm value={value} setValue={setValue} search={search} searchTab={activeTab} inputRef={inputRef} suggestions={suggestions} suggestionsOpen={suggestionsOpen} setSuggestionsOpen={setSuggestionsOpen} startVoice={startVoice} /></div>
        <div className="result-actions"><button className="icon-button" aria-label="Open quick actions" onClick={() => setCommandPaletteOpen(true)}><Sparkles size={17}/></button><button className={`icon-button ${ghostMode ? 'privacy-on' : ''}`} aria-label="Toggle Ghost Privacy Shield" aria-pressed={ghostMode} onClick={() => setGhostMode(!ghostMode)}><ShieldCheck size={17}/></button><button className="icon-button" aria-label="Instant Burn local data" onClick={() => void burnLocalData()}><Flame size={17}/></button><button className="icon-button" aria-label="Search history" onClick={() => { setHistory(readHistory()); setHistoryOpen(true) }}><History size={17}/></button><button className="icon-button" aria-label="Toggle color theme" onClick={switchTheme}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button></div>
      </div> : <><div className="system-status"><span className="status-dot"/> PIXBLIX CORE v1.0 <span aria-hidden="true">•</span> ONLINE</div><nav className="nav-actions" aria-label="Quick links"><button className="nav-link" onClick={() => search(value || 'AI art', 'image')}>Images</button><button className="nav-link" onClick={() => search(value || 'Global technology news', 'news')}>News</button><button className="nav-link" onClick={() => search(value || 'Technology documentaries', 'video')}>Videos</button><button className="icon-button" aria-label="Open quick actions" onClick={() => setCommandPaletteOpen(true)}><Sparkles size={17}/></button><button className={`icon-button ${ghostMode ? 'privacy-on' : ''}`} aria-label="Toggle Ghost Privacy Shield" aria-pressed={ghostMode} onClick={() => setGhostMode(!ghostMode)}><ShieldCheck size={17}/></button><button className="icon-button" aria-label="Instant Burn local data" onClick={() => void burnLocalData()}><Flame size={17}/></button><button className="icon-button" aria-label="Toggle focus mode" aria-pressed={focusMode} onClick={() => setFocusMode(!focusMode)}><Focus size={17}/></button><button className="icon-button" aria-label="Search history" onClick={() => { setHistory(readHistory()); setHistoryOpen(true) }}><History size={17}/></button><button className="icon-button" aria-label="Toggle color theme" onClick={switchTheme}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button></nav></>}
    </header>

    {!resultMode ? <><section className={`hero ${focusMode ? 'focus-mode' : ''}`} aria-labelledby="hero-title">
      <div className="hero-logo"><PixblixLogo/></div>
      <div className="hero-kicker"><span className="status-dot"/> DIGITAL WORLD SEARCH ENGINE</div>
      <h1 className="hero-title" id="hero-title">Your signal to the <span>world.</span></h1>
      <p className="hero-copy">A clearer window into what’s happening across technology, science, and the digital universe.</p>
      <div className="search-wrap"><SearchForm value={value} setValue={setValue} search={search} searchTab="web" inputRef={inputRef} suggestions={suggestions} suggestionsOpen={suggestionsOpen} setSuggestionsOpen={setSuggestionsOpen} startVoice={startVoice}/></div>
      <div className="button-row"><button className="action-button primary" onClick={() => search()}><Search size={16}/> Pixblix Search</button><button className="action-button" onClick={() => search(trending[Math.floor(Math.random() * trending.length)])}><Sparkles size={16}/> Quantum Lucky</button></div>
      {!focusMode && <div className="trending"><div className="trending-label">Trending across the network</div>{trending.map((item) => <button className="trend-chip" key={item} onClick={() => search(item)}>{item}</button>)}</div>}
    </section>{!focusMode && <HomeCommandCenter onSearch={(query) => search(query)} />}</> : <section className="results-body">
      <nav className="tab-row" aria-label="Search categories">{(['web','image','news','video'] as SearchTab[]).map((tab) => <button key={tab} className={`tab-link ${activeTab === tab ? 'active' : ''}`} aria-current={activeTab === tab ? 'page' : undefined} onClick={() => openTab(tab)}>{labels[tab]}</button>)}</nav>
      <div className="results-meta"><span>{data?.totalResults || 'Searching the digital world'} results for <strong>“{queryParam}”</strong>{data?.demo && <span className="demo-pill" style={{marginLeft:10}}>DEMO MODE</span>}</span><span>{data ? `${Number(data.searchTime).toFixed(2)}s via Pixblix Neural Core` : 'Pixblix Neural Core'}</span></div>
      {isLoading && <div className="result-column" aria-label="Loading search results">{[0,1,2].map((i) => <div className="loading-card" key={i}><div className="skeleton" style={{width:'32%'}}/><div className="skeleton" style={{width:'66%',height:22}}/><div className="skeleton" style={{width:'90%'}}/><div className="skeleton" style={{width:'75%'}}/></div>)}</div>}
      {error && <div className="empty-note" role="alert">Search could not be completed right now. Please try again.</div>}
      {data && !isLoading && <SearchResults data={data} tab={activeTab} query={queryParam} onImage={setLightbox} />}
    </section>}

    <footer className="page-footer"><div className="footer-links"><span>© 2026 Pixblix</span><button className="text-button" onClick={() => window.alert('Pixblix helps you explore publicly available information across the digital world.')}>About Pixblix</button><button className="text-button" onClick={() => window.alert('Search history stays on this device and can be cleared at any time.')}>Privacy</button><button className="text-button" onClick={() => { setHistory(readHistory()); setHistoryOpen(true) }}>Settings</button><button className="text-button" onClick={install}><ArrowDownToLine size={13} style={{display:'inline',verticalAlign:'middle',marginRight:5}}/>Install App</button></div>{demoVisible && data?.demo && <div className="demo-pill"><span className="status-dot" style={{background:'var(--gold)',boxShadow:'none'}}/> Demo search results <button aria-label="Dismiss demo notice" onClick={() => setDemoVisible(false)}><X size={12}/></button></div>}</footer>

    {commandPaletteOpen && <Modal title="Quick actions" close={() => setCommandPaletteOpen(false)}><p className="command-hint">Jump to a search mode or control Pixblix without leaving the keyboard.</p><div className="command-groups"><section className="command-group" aria-label="Search modes"><div className="command-group-title">SEARCH MODES</div><button className="command-item" onClick={() => runQuickSearch('web', 'AI Processors')}><Globe2 size={17}/><span><strong>Search the web</strong><small>Explore pages and answers</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => runQuickSearch('image', 'AI art')}><ImageIcon size={17}/><span><strong>Search images</strong><small>Find visual inspiration</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => runQuickSearch('news', 'Global technology news')}><Newspaper size={17}/><span><strong>Search news</strong><small>Read the latest stories</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => runQuickSearch('video', 'Technology documentaries')}><Play size={17}/><span><strong>Search videos</strong><small>Discover video results</small></span><kbd>↵</kbd></button></section><section className="command-group" aria-label="Workspace actions"><div className="command-group-title">WORKSPACE</div><button className="command-item" onClick={() => { setCommandPaletteOpen(false); setHistory(readHistory()); setHistoryOpen(true) }}><History size={17}/><span><strong>Open search history</strong><small>Return to a recent query</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => { setCommandPaletteOpen(false); setFocusMode(!focusMode) }}><Focus size={17}/><span><strong>{focusMode ? 'Exit focus mode' : 'Toggle focus mode'}</strong><small>{focusMode ? 'Show your digital desk again' : 'Hide distractions'}</small></span><kbd>↵</kbd></button><button className="command-item" onClick={() => { setCommandPaletteOpen(false); switchTheme() }}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}<span><strong>Switch to {theme === 'dark' ? 'light' : 'dark'} theme</strong><small>Change the page appearance</small></span><kbd>↵</kbd></button></section></div><p className="command-footer"><kbd>Esc</kbd> to close <span><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd> to toggle</span></p></Modal>}
    {historyOpen && <Modal title="Search history" close={() => setHistoryOpen(false)}><p className="hero-copy" style={{fontSize:12,marginBottom:12}}>Your recent searches are saved only on this device.</p>{history.length ? history.map((item) => <div className="history-row" key={item}><button onClick={() => search(item)}>{item}</button><Clock3 size={14} color="var(--muted-foreground)"/></div>) : <div className="empty-note">Your searches will appear here.</div>}<button className="text-button" style={{marginTop:16}} onClick={() => { localStorage.removeItem('pixblix-history'); setHistory([]) }}>Clear history</button></Modal>}
    {listening && <Modal title="Listening for your search" close={() => setListening(false)}><div className="listening"><div className="soundwave" aria-label="Microphone listening">{Array.from({length:9},(_,i)=><i key={i}/>)}</div><p style={{margin:0,color:'var(--muted-foreground)'}}>Speak now. Pixblix is listening.</p><button className="action-button" onClick={() => setListening(false)}>Cancel</button></div></Modal>}
    {lightbox && <Modal title={lightbox.title} close={() => setLightbox(null)}><img className="lightbox-image" src={lightbox.image} alt={lightbox.title}/><div className="lightbox-actions"><a className="action-button primary" href={lightbox.image} download target="_blank" rel="noreferrer"><ArrowDownToLine size={15}/> Download</a><a className="action-button" href={lightbox.link} target="_blank" rel="noopener noreferrer">Visit site <ArrowRight size={15}/></a></div></Modal>}
  </main>
}

type SpeechRecognitionLike = { lang: string; interimResults: boolean; onresult: (event: {results: ArrayLike<ArrayLike<{transcript:string}>>}) => void; onerror: () => void; onend: () => void; start: () => void }
function SearchForm({value,setValue,search,searchTab,inputRef,suggestions,suggestionsOpen,setSuggestionsOpen,startVoice}:{value:string;setValue:(value:string)=>void;search:(value?:string,tab?:SearchTab)=>void;searchTab:SearchTab;inputRef:React.RefObject<HTMLInputElement|null>;suggestions:string[];suggestionsOpen:boolean;setSuggestionsOpen:(value:boolean)=>void;startVoice:()=>void}) {
  return <form className="search-box" role="search" onSubmit={(event)=>{event.preventDefault();search(value,searchTab)}}>
    <Search className="search-field-icon" size={19}/><input ref={inputRef} className="search-input" value={value} onChange={(event)=>setValue(event.target.value)} onFocus={()=>setSuggestionsOpen(true)} onBlur={()=>window.setTimeout(()=>setSuggestionsOpen(false),140)} aria-label="Search the web" placeholder="Search anything in the digital world…" autoComplete="off"/>
    <div className="search-tools">{value && <button type="button" className="tool-button" aria-label="Clear search" onMouseDown={(event)=>event.preventDefault()} onClick={()=>{setValue('');inputRef.current?.focus()}}><X size={17}/></button>}<button type="button" className="tool-button" aria-label="Voice search" onClick={startVoice}><Mic size={18}/></button></div>
    {suggestionsOpen && suggestions.length > 0 && <div className="search-suggestions"><div className="suggestion-label">{value ? 'Suggestions' : 'Recent & trending'}</div>{suggestions.map((item)=><button type="button" className="suggestion" key={item} onMouseDown={(event)=>event.preventDefault()} onClick={()=>search(item,searchTab)}><History size={15}/>{item}<ArrowRight size={14} style={{marginLeft:'auto'}}/></button>)}</div>}
  </form>
}
function SearchResults({data,tab,query,onImage}:{data:SearchResponse;tab:SearchTab;query:string;onImage:(image:{image:string;title:string;link:string})=>void}) {
  if(tab==='image') return <div className="image-grid">{data.results.map((item)=><button className="image-card" key={item.link} onClick={()=>onImage({image:item.image||item.thumbnail||'',title:item.title,link:item.link})}><img src={item.thumbnail||item.image} alt={item.title} loading="lazy"/><div className="image-caption"><span>{item.title}</span><span>HD</span></div></button>)}</div>
  if(tab==='news'||tab==='video') return <div className="feed-list">{data.results.map((item)=><a className="feed-card" href={item.link} target="_blank" rel="noopener noreferrer" key={item.link}><div className={tab==='video'?'video-thumb':''}><img src={item.thumbnail||item.image} alt="" loading="lazy"/>{tab==='video'&&<span className="duration"><Play size={10} style={{display:'inline',verticalAlign:'middle'}}/> {item.duration}</span>}</div><div><div className="feed-source">{item.source} <span style={{color:'var(--muted-foreground)'}}>· {item.publishedAt}</span></div><h3>{item.title}</h3><p>{item.snippet}</p></div></a>)}</div>
  return <div className="result-layout"><div className="result-column"><article className="ai-card"><h2 className="ai-title"><BrainCircuit size={17}/> Pixblix Knowledge Brief</h2><p className="ai-answer">{data.answer}</p><div className="ai-card-foot"><Sparkles size={13}/> Keyless public-source summary{data.answerSource && <><span>·</span><a href={data.answerSource} target="_blank" rel="noopener noreferrer">Read the source</a></>}</div></article>{data.results.map((item)=><article className="result-item" key={item.link}><div className="result-domain"><span className="favicon"><Globe2 size={13}/></span><span>{item.displayLink}</span><span aria-hidden="true">›</span><span>{query}</span></div><a className="result-title" href={item.link} target="_blank" rel="noopener noreferrer">{item.title}</a><p className="result-snippet">{item.snippet}</p></article>)}<h2 className="section-heading">People also ask</h2><div className="question-card">{data.questions.map(({question,answer})=><details key={question}><summary>{question}</summary><p className="question-answer">{answer}</p></details>)}</div><nav className="pagination" aria-label="Pagination"><button className="page-number" disabled><ArrowLeft size={14}/> Prev</button>{[1,2,3,4,5].map((n)=><a key={n} className={`page-number ${n===1?'active':''}`} href={`/search?q=${encodeURIComponent(query)}&tab=web&start=${(n-1)*10+1}`}>{n}</a>)}<a className="page-number" href={`/search?q=${encodeURIComponent(query)}&tab=web&start=11`}>Next <ArrowRight size={14}/></a></nav></div><aside className="knowledge-card"><div className="knowledge-visual" style={{backgroundImage:`url('${data.results[0]?.image}')`}}><h2 className="knowledge-name">{query}</h2></div><div className="knowledge-content"><p className="knowledge-subtitle">Digital world topic · Pixblix overview</p><p className="result-snippet" style={{marginBottom:12}}>{data.answer}</p><div className="fact-row"><span>Explore</span><strong>Ideas & research</strong></div><div className="fact-row"><span>Coverage</span><strong>Global</strong></div><div className="fact-row"><span>Updated</span><strong>Today</strong></div></div></aside></div>
}
function Modal({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}) { return <div className="modal-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)close()}}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-button" aria-label="Close" onClick={close}><X size={16}/></button></div>{children}</section></div> }
